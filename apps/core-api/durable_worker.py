"""PostgreSQL-authoritative durable worker engine; no production startup hook."""
import asyncio
import logging
from time import monotonic
import json
import re
from collections.abc import Awaitable, Callable, Mapping
from contextlib import suppress
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID, uuid4

import httpx
from worker_observability import WorkerMetrics, metrics_listener
from pydantic import BaseModel, ConfigDict, Field, ValidationError

JobKind = Literal["chat_response", "comparison", "agent_run", "knowledge_ingest", "team_run", "workflow_run", "local_chat", "gemini_chat"]
JobState = Literal["queued", "running", "succeeded", "failed", "cancelled", "reconciliation_required"]
Rpc = Callable[[str, dict[str, object]], Awaitable[bytes]]
KINDS = {"chat_response", "comparison", "agent_run", "knowledge_ingest", "team_run", "workflow_run", "local_chat", "gemini_chat"}


class WorkerUnavailable(Exception):
    """An RPC may have committed. Do not replay that call automatically."""


class JobCommitted(Exception):
    """A fenced handler has atomically committed its terminal state and result."""


class JobOutcomeUnknown(Exception):
    """A fenced write may have committed; leave recovery to the authoritative lease."""


class JobFailure(Exception):
    def __init__(self, code: str, *, retryable: bool = False):
        if not re.fullmatch(r"[A-Z][A-Z0-9_]{0,63}", code):
            raise ValueError("Invalid job error")
        self.code = code
        self.retryable = retryable
        super().__init__(code)


class DurableJob(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", frozen=True)
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    kind: JobKind
    resource_id: UUID
    state: JobState
    attempt: int = Field(ge=0, le=5)
    max_attempts: int = Field(ge=1, le=5)
    fence: int = Field(ge=0, le=2**53 - 1)
    deadline: datetime
    lease_until: datetime | None
    effect_started: bool
    cancel_requested: bool
    result: dict[str, object] | None
    error_code: str | None


class WorkerRPC:
    """Fixed service-only Data API calls. Client is configured by trusted deployment code."""
    _names = frozenset({"enqueue_durable_job", "claim_durable_job", "heartbeat_durable_job",
                        "mark_durable_job_effect", "finish_durable_job", "reap_durable_jobs", "read_durable_job"})

    def __init__(self, client: httpx.AsyncClient):
        self._client = client

    async def __call__(self, name: str, parameters: dict[str, object]) -> bytes:
        if name not in self._names:
            raise WorkerUnavailable("Unsupported worker RPC")
        try:
            async with asyncio.timeout(10), self._client.stream(
                "POST", "/rest/v1/rpc/" + name, json=parameters, follow_redirects=False,
            ) as response:
                if response.status_code != 200:
                    raise WorkerUnavailable("Worker RPC unavailable")
                data = bytearray()
                async for chunk in response.aiter_bytes():
                    if len(data) + len(chunk) > 128 * 1024:
                        raise WorkerUnavailable("Worker RPC response too large")
                    data.extend(chunk)
                return bytes(data)
        except (TimeoutError, httpx.HTTPError):
            raise WorkerUnavailable("Worker RPC outcome unknown") from None


class WorkerStore:
    def __init__(self, rpc: Rpc):
        self._rpc = rpc

    async def _job(self, name: str, params: dict[str, object]) -> DurableJob | None:
        body = await self._rpc(name, params)
        if body.strip() == b"null":
            return None
        try:
            return DurableJob.model_validate_json(body)
        except ValidationError:
            raise WorkerUnavailable("Invalid worker job response") from None

    async def _code(self, name: str, params: dict[str, object], allowed: set[str]) -> str:
        try:
            value = json.loads(await self._rpc(name, params))
        except (ValueError, UnicodeError):
            raise WorkerUnavailable("Invalid worker status") from None
        if not isinstance(value, str) or value not in allowed:
            raise WorkerUnavailable("Invalid worker status")
        return value

    async def claim(self, worker: UUID, lease_seconds: int, kinds: tuple[JobKind, ...]) -> DurableJob | None:
        job = await self._job("claim_durable_job", {"p_worker": str(worker), "p_lease_seconds": lease_seconds,
                                                     "p_kinds": list(kinds)})
        if job and (job.state != "running" or job.kind not in kinds or job.fence < 1
                    or job.attempt < 1 or job.attempt > job.max_attempts or job.effect_started
                    or job.cancel_requested or job.lease_until is None
                    or job.lease_until.tzinfo is None or job.deadline.tzinfo is None
                    or job.lease_until > job.deadline or job.result is not None):
            raise WorkerUnavailable("Invalid claimed job")
        return job

    @staticmethod
    def binding(job: DurableJob, worker: UUID) -> dict[str, object]:
        return {"p_id": str(job.id), "p_worker": str(worker), "p_fence": job.fence}

    async def heartbeat(self, job: DurableJob, worker: UUID, lease_seconds: int) -> bool:
        params = {**self.binding(job, worker), "p_lease_seconds": lease_seconds}
        return await self._code("heartbeat_durable_job", params, {"RENEWED", "LOST"}) == "RENEWED"

    async def mark_effect(self, job: DurableJob, worker: UUID) -> bool:
        # ALREADY_MARKED is not authorization to dispatch again.
        return await self._code("mark_durable_job_effect", self.binding(job, worker),
                                {"MARKED", "LOST", "ALREADY_MARKED"}) == "MARKED"

    async def finish(self, job: DurableJob, worker: UUID, outcome: Literal["succeeded", "failed", "retry"],
                     result: dict[str, object] | None = None, error: str | None = None) -> str:
        params = {**self.binding(job, worker), "p_outcome": outcome, "p_result": result, "p_error": error}
        return await self._code("finish_durable_job", params,
                                {"LOST", "SUCCEEDED", "FAILED", "QUEUED", "CANCELLED", "RECONCILIATION_REQUIRED"})

    async def read(self, job_id: UUID) -> DurableJob | None:
        result = await self._job("read_durable_job", {"p_id": str(job_id)})
        if result is not None and result.id != job_id:
            raise WorkerUnavailable("Invalid job identity")
        return result


Handler = Callable[[DurableJob], Awaitable[dict[str, object]]]


class DurableWorker:
    """One engine with a fixed internal handler map. No live provider or tool fallback."""

    def __init__(self, store: WorkerStore, handlers: Mapping[JobKind, Handler], *, lease_seconds: int = 15,
                 worker_id: UUID | None = None):
        if not handlers or not set(handlers) <= KINDS or type(lease_seconds) is not int or not 3 <= lease_seconds <= 60:
            raise ValueError("Invalid worker configuration")
        self.store = store
        self.handlers = dict(handlers)
        self.lease_seconds = lease_seconds
        self.id = worker_id or uuid4()
        self.metrics = WorkerMetrics(self.handlers)

    async def _watch(self, job: DurableJob):
        while True:
            await asyncio.sleep(self.lease_seconds / 3)
            if not await self.store.heartbeat(job, self.id, self.lease_seconds):
                return

    async def _handle(self, job: DurableJob) -> tuple[str, dict[str, object] | None, str | None]:
        remaining = (job.deadline - datetime.now(UTC)).total_seconds()
        if remaining <= 0:
            return "failed", None, "DEADLINE_EXCEEDED"
        try:
            async with asyncio.timeout(remaining):
                result = await self.handlers[job.kind](job)
            if not isinstance(result, dict) or len(json.dumps(result, allow_nan=False).encode()) > 60000:
                return "failed", None, "INVALID_HANDLER_RESULT"
            return "succeeded", result, None
        except JobCommitted:
            return "committed", None, None
        except JobOutcomeUnknown:
            return "unknown", None, None
        except TimeoutError:
            return "failed", None, "DEADLINE_EXCEEDED"
        except JobFailure as failure:
            return ("retry" if failure.retryable else "failed"), None, failure.code
        except Exception:
            return "failed", None, "HANDLER_FAILED"

    async def run_once(self) -> bool:
        try:
            job = await self.store.claim(self.id, self.lease_seconds, tuple(self.handlers))
        except WorkerUnavailable:
            self.metrics.poll("unavailable")
            raise
        self.metrics.poll("idle" if job is None else "claimed")
        if job is None:
            return False
        self.metrics.active = 1
        started = monotonic()
        outcome_label = 'interrupted'
        handler = asyncio.create_task(self._handle(job))
        watcher = asyncio.create_task(self._watch(job))
        try:
            done, _ = await asyncio.wait((handler, watcher), return_when=asyncio.FIRST_COMPLETED)
            if watcher in done:
                # Lost lease or unknown heartbeat outcome: stop work without committing a stale result.
                watcher.result()
                outcome_label = "lease_lost"
                return True
            outcome, result, error = handler.result()
            # SQL rechecks membership, cancellation, fence, lease and deadline atomically.
            if outcome == "unknown":
                outcome_label = "OUTCOME_UNKNOWN"
            elif outcome != "committed":
                outcome_label = await self.store.finish(job, self.id, outcome, result, error)
            else:
                outcome_label = "COMMITTED"
            return True
        except WorkerUnavailable:
            outcome_label = "OUTCOME_UNKNOWN"
            raise
        except asyncio.CancelledError:
            # Graceful shutdown leaves the authoritative lease for bounded recovery.
            # No automatic retry of a finish whose outcome may already have committed.
            raise
        finally:
            self.metrics.finish(job.kind, outcome_label, monotonic()-started)
            self.metrics.active = 0
            logging.getLogger("thinkframe.worker").info(json.dumps({"event": "job_attempt", "kind": job.kind,
                "outcome": outcome_label, "elapsed_ms": round((monotonic()-started)*1000)}))
            for task in (handler, watcher):
                if not task.done():
                    task.cancel()
            for task in (handler, watcher):
                with suppress(asyncio.CancelledError, WorkerUnavailable):
                    await task

    async def serve(self, stop: asyncio.Event, *, poll_seconds: float = 0.5):
        if not 0.1 <= poll_seconds <= 5:
            raise ValueError("Invalid polling bound")
        from redis_coordination import wait_for_job
        async with metrics_listener(self.metrics):
            while not stop.is_set():
                try:
                    worked = await self.run_once()
                except WorkerUnavailable:
                    worked = False
                if not worked:
                    await wait_for_job(stop, poll_seconds)

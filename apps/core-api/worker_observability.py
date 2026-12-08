"""Opt-in loopback exporter; never stores job identifiers, payloads or credentials."""
import asyncio
import hmac
import os
import re
from collections import Counter
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from time import monotonic

PORTS = {"knowledge_ingest": 8061, "local_chat": 8062, "workflow_run": 8063, "gemini_chat": 8064}
OUTCOMES = frozenset({"LOST", "SUCCEEDED", "FAILED", "QUEUED", "CANCELLED",
    "RECONCILIATION_REQUIRED", "COMMITTED", "OUTCOME_UNKNOWN", "lease_lost", "interrupted"})


class WorkerMetrics:
    def __init__(self, kinds):
        self.kinds = tuple(sorted(kinds))
        self.polls = Counter()
        self.attempts = Counter()
        self.elapsed = Counter()
        self.active = 0
        self.started = monotonic()
        self.last_poll = None

    def poll(self, status):
        if status in {"idle", "claimed", "unavailable"}:
            self.polls[status] += 1
            self.last_poll = monotonic()

    def finish(self, kind, outcome, elapsed):
        if kind not in self.kinds:
            return
        outcome = outcome if outcome in OUTCOMES else "interrupted"
        key = (kind, outcome)
        self.attempts[key] += 1
        self.elapsed[key] += max(0, min(86400, elapsed))

    def render(self):
        now = monotonic()
        lines = [
            "# TYPE thinkframe_worker_uptime_seconds gauge",
            f"thinkframe_worker_uptime_seconds {now-self.started:.3f}",
            "# TYPE thinkframe_worker_active gauge",
            f"thinkframe_worker_active {self.active}",
            "# TYPE thinkframe_worker_last_poll_age_seconds gauge",
            f"thinkframe_worker_last_poll_age_seconds {now-self.last_poll if self.last_poll is not None else -1:.3f}",
            "# TYPE thinkframe_worker_polls_total counter",
        ]
        for status in ("idle", "claimed", "unavailable"):
            lines.append(f'thinkframe_worker_polls_total{{outcome="{status}"}} {self.polls[status]}')
        lines += ["# TYPE thinkframe_worker_attempts_total counter", "# TYPE thinkframe_worker_attempt_seconds_total counter"]
        for kind in self.kinds:
            for outcome in sorted(OUTCOMES):
                key = (kind, outcome)
                labels = f'kind="{kind}",outcome="{outcome}"'
                lines += [f"thinkframe_worker_attempts_total{{{labels}}} {self.attempts[key]}",
                          f"thinkframe_worker_attempt_seconds_total{{{labels}}} {self.elapsed[key]:.6f}"]
        return ("\n".join(lines) + "\n").encode("ascii")


def token(path):
    with Path(path).open("rb") as stream:
        raw = stream.read(257)
    value = raw.strip()
    if len(raw) == 257 or not re.fullmatch(rb"[A-Za-z0-9_-]{32,256}", value):
        raise ValueError("Invalid metrics token")
    return value


@asynccontextmanager
async def metrics_listener(metrics):
    if os.getenv("THINKFRAME_WORKER_METRICS_ENABLED") != "true":
        yield
        return
    if len(metrics.kinds) != 1 or metrics.kinds[0] not in PORTS:
        raise RuntimeError("Unsupported metrics worker")
    key = token(os.environ["THINKFRAME_METRICS_TOKEN_FILE"])
    active = set()

    async def request(reader, writer):
        task = asyncio.current_task()
        if len(active) >= 8:
            writer.close()
            return
        active.add(task)
        try:
            async with asyncio.timeout(3):
                raw = await reader.readuntil(b"\r\n\r\n")
                lines = raw[:-4].split(b"\r\n")
                headers = {}
                for line in lines[1:]:
                    name, sep, value = line.partition(b":")
                    if not sep or not re.fullmatch(rb"[A-Za-z0-9-]{1,64}", name) or name.lower() in headers:
                        raise ValueError
                    headers[name.lower()] = value.strip()
                if (lines[0] != b"GET /internal/metrics HTTP/1.1"
                        or b"transfer-encoding" in headers
                        or headers.get(b"content-length", b"0") != b"0"):
                    status, body = b"400 Bad Request", b"Bad request\n"
                elif not hmac.compare_digest(headers.get(b"authorization", b""), b"Bearer " + key):
                    status, body = b"401 Unauthorized", b"Unauthorized\n"
                else:
                    status, body = b"200 OK", metrics.render()
                writer.write(b"HTTP/1.1 " + status + b"\r\nContent-Type: text/plain; version=0.0.4\r\n"
                    b"Cache-Control: no-store\r\nConnection: close\r\nContent-Length: "
                    + str(len(body)).encode("ascii") + b"\r\n\r\n" + body)
                await writer.drain()
        except (ValueError, OSError, TimeoutError, asyncio.IncompleteReadError, asyncio.LimitOverrunError):
            pass
        finally:
            writer.close()
            active.discard(task)
            with suppress(OSError, TimeoutError):
                await asyncio.wait_for(writer.wait_closed(), timeout=1)

    server = await asyncio.start_server(request, "127.0.0.1", PORTS[metrics.kinds[0]], limit=8192, backlog=8)
    try:
        async with server:
            yield
    finally:
        pending = tuple(active)
        for task in pending:
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)

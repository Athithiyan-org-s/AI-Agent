"""Custom provider-neutral bounded plan executor. No tools or model-selected permissions."""
import asyncio
import json
from collections.abc import Awaitable, Callable, Mapping
from dataclasses import dataclass
from typing import Protocol

from agent_plan import Plan, Task
from durable_worker import JobFailure
from provider_contracts import ExecutionRequest, ExecutionResponse


class TextGateway(Protocol):
    async def execute(self, request: ExecutionRequest) -> ExecutionResponse: ...


@dataclass(frozen=True, slots=True)
class EngineBudget:
    step_limit: int
    unit_limit: int
    timeout_seconds: int
    output_bytes_per_step: int = 1024

    def __post_init__(self):
        if (type(self.step_limit) is not int or not 1 <= self.step_limit <= 25
                or type(self.unit_limit) is not int or not 1024 <= self.unit_limit <= 65536
                or type(self.timeout_seconds) is not int or not 1 <= self.timeout_seconds <= 120
                or type(self.output_bytes_per_step) is not int or not 1 <= self.output_bytes_per_step <= 8192):
            raise ValueError("Invalid engine budget")


@dataclass(frozen=True, slots=True)
class EngineResult:
    outputs: Mapping[str, str]
    total_units: int
    last_output: str


async def run_plan(plan: Plan, budget: EngineBudget, gateway: TextGateway, *,
                   allowed_actions: frozenset[str],
                   build_request: Callable[[Task, Mapping[str, str]], ExecutionRequest],
                   reauthorize: Callable[[], Awaitable[None]],
                   record: Callable[[Task, int, str, int, int], Awaitable[None]]) -> EngineResult:
    """Executor, not an authorization grant. Each step uses the governed gateway.

    Durable callers must reauthorize from the current lease/identity before every
    dispatch and fence each recorded result. No retry of an uncertain effect.
    Input/output byte budgets supplement, never replace, provider token quotas.
    """
    plan = Plan.from_proposal({"version": 1, "tasks": [
        {"id": t.task_id, "action": t.action, "after": sorted(t.dependencies)}
        for t in plan.tasks]}, step_limit=budget.step_limit)
    if not allowed_actions or any(t.action not in allowed_actions for t in plan.tasks):
        raise JobFailure("INVALID_AGENT_PLAN")
    outputs: dict[str, str] = {}
    last = ""
    total = 0
    binding = None
    seen_requests = set()
    try:
        async with asyncio.timeout(budget.timeout_seconds):
            while len(outputs) < len(plan.tasks):
                await reauthorize()
                ready = plan.ready(completed=frozenset(outputs), running=frozenset(), concurrency=1)
                if not ready:
                    raise JobFailure("INVALID_AGENT_PLAN")
                task = ready[0]
                request = build_request(task, {k: outputs[k] for k in sorted(task.dependencies)})
                request = ExecutionRequest.model_validate(request.model_dump())
                scope = (request.workspace_id, request.user_id, request.model, request.credential)
                if binding is None:
                    binding = scope
                if scope != binding or request.request_id in seen_requests:
                    raise JobFailure("INVALID_AGENT_SCOPE")
                seen_requests.add(request.request_id)
                units = sum(len(m.content.encode("utf-8")) for m in request.messages)
                if total + units + budget.output_bytes_per_step > budget.unit_limit:
                    raise JobFailure("AGENT_BUDGET_EXHAUSTED")
                response = await gateway.execute(request)
                text = response.text
                output = len(text.encode("utf-8"))
                if not 1 <= output <= budget.output_bytes_per_step or response.finish.reason != "stop":
                    raise JobFailure("INVALID_AGENT_OUTPUT")
                await reauthorize()
                await record(task, len(outputs) + 1, text, units, output)
                outputs[task.task_id] = text
                total += units + output
                last = text
    except TimeoutError:
        raise JobFailure("AGENT_DEADLINE_EXCEEDED") from None
    return EngineResult(dict(outputs), total, last)


def parse_model_plan(text: str, *, step_limit: int, allowed_actions: frozenset[str]) -> Plan:
    """Only bounded JSON and the server's allowlisted actions; no executable code."""
    if not isinstance(text, str) or len(text.encode("utf-8")) > 16384:
        raise JobFailure("INVALID_AGENT_PLAN")

    def unique_pairs(items):
        result = {}
        for key, value in items:
            if key in result:
                raise ValueError("Duplicate plan field")
            result[key] = value
        return result

    try:
        plan = Plan.from_proposal(json.loads(text, object_pairs_hook=unique_pairs), step_limit=step_limit)
        if not allowed_actions or any(t.action not in allowed_actions for t in plan.tasks):
            raise ValueError("Unapproved action")
    except (ValueError, TypeError, RecursionError):
        raise JobFailure("INVALID_AGENT_PLAN") from None
    return plan

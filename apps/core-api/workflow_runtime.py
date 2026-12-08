"""Fixed pure-tool workflow execution; SQL owns the immutable plan and lease."""
import json
import os
from typing import Literal
from uuid import UUID, uuid5

from pydantic import BaseModel, ConfigDict, Field, model_validator
from durable_worker import JobFailure, WorkerUnavailable
from tool_registry import ToolRegistry, ToolRequest, ToolUnavailable


def enabled():
    return os.getenv("THINKFRAME_WORKFLOWS_ENABLED") == "true"


class Node(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    id: str = Field(pattern=r"^[a-z][a-z0-9_-]{0,39}$")
    tool: Literal["text_stats", "sha256", "json_keys"]
    input: str | None = Field(default=None, max_length=8192, repr=False)
    from_node: str | None = Field(default=None, pattern=r"^[a-z][a-z0-9_-]{0,39}$")

    @model_validator(mode="after")
    def source(self):
        if (self.input is None) == (self.from_node is None):
            raise ValueError("Exactly one input source required")
        if self.input is not None and len(self.input.encode()) > 8192:
            raise ValueError("Input exceeds byte limit")
        return self


class WorkflowPlan(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    plan: list[Node] = Field(min_length=1,max_length=8,repr=False)

    @model_validator(mode="after")
    def graph(self):
        seen = set()
        for node in self.plan:
            if node.id in seen or (node.from_node is not None and node.from_node not in seen):
                raise ValueError("Invalid workflow dependency")
            seen.add(node.id)
        raw = json.dumps([n.model_dump(exclude_none=True) for n in self.plan], ensure_ascii=False)
        if len(raw.encode()) > 30000:
            raise ValueError("Workflow exceeds byte limit")
        return self


class WorkflowContext(WorkflowPlan):
    id: UUID
    workspace_id: UUID
    actor_id: UUID


def make_workflow_handler(rpc,store,worker_id):
    registry = ToolRegistry()

    async def run(job):
        if not enabled():
            raise JobFailure("WORKFLOW_DISABLED")
        binding = store.binding(job, worker_id)
        context = WorkflowContext.model_validate_json(await rpc("read_tool_workflow_context",binding))
        if (context.id,context.workspace_id,context.actor_id) != (job.resource_id,job.workspace_id,job.actor_id):
            raise JobFailure("INVALID_WORKFLOW_CONTEXT")

        async def authorize(workspace_id):
            if workspace_id != job.workspace_id:
                raise JobFailure("INVALID_WORKFLOW_CONTEXT")
            # This check locks and reauthorizes the same lease, immutable plan,
            # current membership and cancellation before/after each pure tool.
            current = WorkflowContext.model_validate_json(await rpc("read_tool_workflow_context",binding))
            if current != context:
                raise JobFailure("WORKFLOW_CONTEXT_CHANGED")

        results = {}
        for node in context.plan:
            raw = node.input if node.input is not None else json.dumps(
                results[node.from_node],sort_keys=True,separators=(",",":"),ensure_ascii=False
            )
            if len(raw.encode())>16384:
                raise JobFailure("WORKFLOW_INPUT_LIMIT")
            try:
                result = await registry.execute(ToolRequest(
                    invocation_id=uuid5(job.id,node.id),workspace_id=job.workspace_id,
                    name=node.tool,input=raw),authorize=authorize)
            except (ToolUnavailable,TimeoutError,WorkerUnavailable):
                # Tools are deterministic, pure, and have no external effects.
                raise JobFailure("WORKFLOW_TOOL_UNAVAILABLE",retryable=True) from None
            if result.error is not None:
                raise JobFailure(result.error)
            results[node.id] = result.data
            if len(json.dumps(results,ensure_ascii=True).encode())>48000:
                raise JobFailure("WORKFLOW_RESULT_LIMIT")
        return {"nodes":results}
    return run

"""Caller-scoped submission, read, and cancellation of durable pure-tool workflows."""
import asyncio
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

from durable_worker import DurableJob
from offline_api import Bearer, rpc
from workflow_runtime import WorkflowPlan, enabled
from tool_registry import enabled as tools_enabled


class Submit(WorkflowPlan):
    operation: Literal["submit"]
    workspace_id: UUID
    id: UUID


class ReadCancel(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operation: Literal["read","cancel"]
    workspace_id: UUID
    id: UUID


class ListRuns(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operation: Literal["list"]
    workspace_id: UUID


class CancelStatus(BaseModel):
    status: Literal["CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"]


Command = Annotated[Submit | ReadCancel | ListRuns, Field(discriminator="operation")]


def install_workflow_routes(app,credentials,authenticated_user,client):
    @app.post("/v1/workflows",response_model=DurableJob | list[DurableJob] | CancelStatus)
    async def workflow(body: Command,authorization: Bearer):
        if not enabled() or not tools_enabled():
            raise HTTPException(404,"NOT_FOUND")
        origin,headers=credentials(authorization)
        params={"p_workspace":str(body.workspace_id)}
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                actor=await authenticated_user(upstream,headers)
                if isinstance(body,ListRuns):
                    data=await rpc(upstream,headers,"list_tool_workflows",params,list[DurableJob])
                    if len(data)>10 or len({j.id for j in data})!=len(data) or any(
                        j.id!=j.resource_id or j.workspace_id!=body.workspace_id
                        or j.actor_id!=actor or j.kind!="workflow_run" for j in data):
                        raise HTTPException(502,"Invalid workflow history")
                    return data
                params["p_id"]=str(body.id)
                if isinstance(body,Submit):
                    data=await rpc(upstream,headers,"submit_tool_workflow",
                        {**params,"p_plan":[n.model_dump(exclude_none=True) for n in body.plan]},DurableJob)
                else:
                    data=await rpc(upstream,headers,"read_tool_workflow",params,DurableJob)
                if (data.id,data.resource_id,data.workspace_id,data.actor_id,data.kind)!=(
                    body.id,body.id,body.workspace_id,actor,"workflow_run"):
                    raise HTTPException(502,"Invalid workflow scope")
                if body.operation=="cancel":
                    value=await rpc(upstream,headers,"cancel_durable_job",params,str)
                    if value not in {"CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"}:
                        raise HTTPException(502,"Invalid cancellation result")
                    return CancelStatus(status=value)
                return data
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Workflow service unavailable") from None

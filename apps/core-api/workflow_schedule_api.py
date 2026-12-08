"""Bounded persisted pure-tool schedule and authenticated webhook commands."""
import asyncio
import os
from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID
import httpx
from fastapi import HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError, model_validator
from durable_worker import DurableJob
from offline_api import Bearer, rpc
from workflow_runtime import WorkflowPlan, enabled
from tool_registry import enabled as tools_enabled

def schedules_enabled():
    return enabled() and tools_enabled() and os.getenv("THINKFRAME_WORKFLOW_SCHEDULES_ENABLED")=="true"

class Strict(BaseModel):
    model_config=ConfigDict(extra="forbid")

class ListSchedules(Strict):
    operation: Literal["list"]
    workspace_id: UUID

class Create(WorkflowPlan):
    operation: Literal["create"]
    workspace_id: UUID
    id: UUID
    title: str=Field(min_length=1,max_length=120)
    trigger_kind: Literal["interval","webhook"]
    interval_minutes: int|None=Field(default=None,strict=True,ge=15,le=1440)
    max_runs: int=Field(strict=True,ge=1,le=100)
    consent: Literal[True]

    @model_validator(mode="after")
    def schedule(self):
        if not self.title.strip() or (self.trigger_kind=="interval")!=(self.interval_minutes is not None) or self.consent is not True:
            raise ValueError("Invalid schedule")
        return self

class Change(Strict):
    operation: Literal["pause","resume","revoke"]
    workspace_id: UUID
    id: UUID
    revision: int=Field(strict=True,ge=1,le=2147483647)

class Trigger(Strict):
    operation: Literal["trigger"]
    workspace_id: UUID
    id: UUID
    event_id: UUID

class Schedule(WorkflowPlan):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    title: str=Field(max_length=120)
    trigger_kind: Literal["interval","webhook"]
    interval_minutes: int|None=Field(ge=15,le=1440)
    max_runs: int=Field(ge=1,le=100)
    runs_created: int=Field(ge=0,le=100)
    state: Literal["active","paused","finished","revoked","expired"]
    revision: int=Field(ge=1,le=2147483647)
    next_at: datetime|None
    last_job_id: UUID|None
    last_outcome: Literal["queued","capacity_skipped","revoked","expired"]|None
    created_at: datetime
    expires_at: datetime

    @model_validator(mode="after")
    def bounds(self):
        if (self.runs_created>self.max_runs or (self.trigger_kind=="interval")!=(self.interval_minutes is not None)
                or self.trigger_kind=="webhook" and self.next_at is not None):
            raise ValueError("Invalid schedule state")
        return self

COMMAND=TypeAdapter(Annotated[ListSchedules|Create|Change|Trigger,Field(discriminator="operation")])

def install_workflow_schedule_routes(app,credentials,authenticated_user,client):
    @app.post("/v1/workflow-schedules",response_model=Schedule|list[Schedule]|DurableJob)
    async def workflow_schedules(request: Request,authorization: Bearer):
        if not schedules_enabled():
            raise HTTPException(404,"NOT_FOUND")
        if request.headers.get("content-type","").split(";",1)[0].strip().lower()!="application/json":
            raise HTTPException(400,"JSON required")
        data=bytearray()
        try:
            async with asyncio.timeout(5):
                async for chunk in request.stream():
                    if len(data)+len(chunk)>65536:
                        raise HTTPException(413,"Request too large")
                    data.extend(chunk)
            body=COMMAND.validate_json(bytes(data))
        except (TimeoutError,ValueError,ValidationError):
            raise HTTPException(400,"Invalid schedule command") from None
        origin,headers=credentials(authorization)
        params={"p_workspace":str(body.workspace_id)}
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                actor=await authenticated_user(upstream,headers)
                def bind(row):
                    if (row.workspace_id,row.actor_id)!=(body.workspace_id,actor):
                        raise HTTPException(502,"Invalid schedule scope")
                    if not isinstance(body,ListSchedules) and row.id!=body.id:
                        raise HTTPException(502,"Invalid schedule identity")
                    return row
                if isinstance(body,ListSchedules):
                    values=await rpc(upstream,headers,"list_workflow_schedules",params,list[Schedule])
                    if len(values)>20 or len({row.id for row in values})!=len(values):
                        raise HTTPException(502,"Invalid schedule history")
                    return [bind(row) for row in values]
                params["p_id"]=str(body.id)
                if isinstance(body,Create):
                    result=bind(await rpc(upstream,headers,"create_workflow_schedule",{
                        **params,"p_title":body.title,"p_plan":[node.model_dump(exclude_none=True) for node in body.plan],
                        "p_trigger":body.trigger_kind,"p_interval":body.interval_minutes,"p_max_runs":body.max_runs,
                        "p_consent":True},Schedule))
                    if (result.title,result.plan,result.trigger_kind,result.interval_minutes,result.max_runs)!=(
                        body.title,body.plan,body.trigger_kind,body.interval_minutes,body.max_runs):
                        raise HTTPException(502,"Invalid schedule binding")
                    return result
                if isinstance(body,Trigger):
                    result=await rpc(upstream,headers,"trigger_workflow_schedule",{**params,"p_event":str(body.event_id)},DurableJob)
                    if (result.workspace_id,result.actor_id,result.kind,result.id)!=(body.workspace_id,actor,"workflow_run",result.resource_id):
                        raise HTTPException(502,"Invalid triggered job")
                    return result
                result=bind(await rpc(upstream,headers,"change_workflow_schedule",{**params,"p_revision":body.revision,"p_action":body.operation},Schedule))
                if result.revision!=body.revision+1:
                    raise HTTPException(502,"Invalid schedule revision")
                return result
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Workflow schedules unavailable") from None

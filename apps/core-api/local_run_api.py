"""Bounded caller-scoped local job submission and history."""
import asyncio
from uuid import UUID
from fastapi import HTTPException, Request
import httpx
from pydantic import TypeAdapter, ValidationError
from offline_api import Bearer, rpc
from local_run_contracts import Command, ListRuns, LocalRun, ReadCancel, Submit, enabled, local_database
from run_events import DurableRunEvents

COMMAND = TypeAdapter(Command)


def install_local_run_routes(app,credentials,authenticated_user,client):
    streams = DurableRunEvents()
    @app.post("/v1/local/runs",response_model=LocalRun | list[LocalRun] | dict)
    async def local_runs(request: Request,authorization: Bearer):
        if request.headers.get("content-type","").split(";",1)[0].lower()!="application/json":
            raise HTTPException(400,"JSON required")
        raw=bytearray()
        try:
            async with asyncio.timeout(5):
                async for chunk in request.stream():
                    if len(raw)+len(chunk)>16384:
                        raise HTTPException(413,"Request too large")
                    raw.extend(chunk)
            body=COMMAND.validate_json(bytes(raw))
        except (ValidationError,ValueError,TimeoutError):
            raise HTTPException(400,"Invalid local run command") from None
        return await execute(body, authorization)

    @app.get("/v1/local/runs/{run_id}/events", include_in_schema=False)
    async def local_events(run_id: UUID, workspace_id: UUID, request: Request, authorization: Bearer):
        async def load():
            return await execute(ReadCancel(operation="read", workspace_id=workspace_id, id=run_id), authorization)
        return await streams.response(request, workspace_id, run_id, load)

    async def execute(body: Command, authorization):
        origin,headers=credentials(authorization)
        if not local_database(origin):
            raise HTTPException(404,"Local storage unavailable")
        if isinstance(body,Submit) and not enabled():
            raise HTTPException(404,"Local execution disabled")
        params={"p_workspace":str(body.workspace_id)}
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                actor=await authenticated_user(upstream,headers)
                def bind(row):
                    if (row.workspace_id,row.actor_id,row.kind,row.id)!=(body.workspace_id,actor,"local_chat",row.resource_id):
                        raise HTTPException(502,"Invalid local run scope")
                    if not isinstance(body,ListRuns) and row.id!=body.id:
                        raise HTTPException(502,"Invalid local run identity")
                    return row
                if isinstance(body,ListRuns):
                    data=await rpc(upstream,headers,"list_local_ai_runs",params,list[LocalRun])
                    if len(data)>10 or len({row.id for row in data})!=len(data):
                        raise HTTPException(502,"Invalid local history")
                    return [bind(row) for row in data]
                params["p_id"]=str(body.id)
                if isinstance(body,Submit):
                    data=bind(await rpc(upstream,headers,"submit_local_ai_run",{
                        **params,"p_mode":body.mode,"p_prompt":body.prompt,"p_max_output":body.max_output,
                        "p_parent":str(body.parent_id) if body.parent_id else None},LocalRun))
                    if (data.mode,data.prompt,data.max_output,data.parent_id)!=(body.mode,body.prompt,body.max_output,body.parent_id):
                        raise HTTPException(502,"Invalid local request binding")
                    return data
                data=bind(await rpc(upstream,headers,"read_local_ai_run",params,LocalRun))
                if body.operation=="cancel":
                    status=await rpc(upstream,headers,"cancel_durable_job",params,str)
                    if status not in {"CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"}:
                        raise HTTPException(502,"Invalid cancellation result")
                    return {"status":status}
                if body.operation=="forget":
                    return {"removed":await rpc(upstream,headers,"forget_local_ai_run",params,bool)}
                return data
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Local run service unavailable") from None

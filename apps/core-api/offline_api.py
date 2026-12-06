"""Caller-authorized private API for disposable synthetic conversations."""
import asyncio
import json
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import HTTPException, Query, Request, Security
from fastapi.security import APIKeyHeader
from fastapi.responses import StreamingResponse
from pydantic import TypeAdapter, ValidationError

from offline_contracts import CancelRequest, CancelResult, Run, RunCreate, Thread, ThreadCreate, TERMINAL, offline_enabled

Bearer = Annotated[str | None, Security(APIKeyHeader(name="Authorization", scheme_name="SupabaseAccessToken",
    description="Bearer followed by the caller's Supabase access token.",auto_error=False))]

RPC_NAMES = {"save_offline_agent","list_offline_agents","submit_offline_agent_run","list_offline_agent_runs","read_offline_agent_run",
             "create_offline_thread","list_offline_threads","submit_offline_run","list_offline_runs",
             "read_offline_run","cancel_durable_job","cancel_offline_lane",
             "list_knowledge_documents","list_knowledge_ingests","list_knowledge_memories","queue_knowledge_ingest",
             "search_knowledge_documents","match_knowledge_chunks","remember_preference","forget_knowledge_document","forget_preference"}


async def rpc(upstream,headers,name,params,shape):
    if name not in RPC_NAMES:
        raise HTTPException(500,"Unavailable")
    try:
        async with upstream.stream("POST","/rest/v1/rpc/"+name,headers=headers,json=params) as response:
            if response.status_code!=200:
                if response.status_code==401:
                    raise HTTPException(401,"Unauthorized")
                if response.status_code==403:
                    raise HTTPException(403,"Forbidden")
                if response.status_code==409:
                    raise HTTPException(409,"Request conflict")
                if response.status_code==400:
                    raise HTTPException(400,"Invalid request")
                raise HTTPException(503,"Offline service unavailable")
            body=bytearray()
            async for chunk in response.aiter_bytes():
                if len(body)+len(chunk)>2*1024*1024:
                    raise HTTPException(502,"Offline response too large")
                body.extend(chunk)
        return TypeAdapter(shape).validate_json(bytes(body))
    except (httpx.HTTPError,ValidationError,ValueError):
        raise HTTPException(503,"Offline service unavailable") from None


def install_offline_routes(app,credentials,authenticated_user,client):
    async def invoke(authorization,name,params,shape):
        if not offline_enabled():
            raise HTTPException(404,"NOT_FOUND")
        origin,headers=credentials(authorization)
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                await authenticated_user(upstream,headers)
                return await rpc(upstream,headers,name,params,shape)
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Offline service unavailable") from None

    @app.get("/v1/offline/threads",response_model=list[Thread])
    async def list_threads(authorization: Bearer, workspace_id: UUID,limit: Annotated[int,Query(ge=1,le=100)]=100):
        return await invoke(authorization,"list_offline_threads",{"p_workspace":str(workspace_id),"p_limit":limit},list[Thread])

    @app.post("/v1/offline/threads",response_model=Thread)
    async def create_thread(body: ThreadCreate,authorization: Bearer):
        return await invoke(authorization,"create_offline_thread",{"p_workspace":str(body.workspace_id),"p_id":str(body.id),"p_title":body.title},Thread)

    @app.get("/v1/offline/runs",response_model=list[Run])
    async def list_runs(authorization: Bearer,workspace_id: UUID,thread_id: UUID | None=None,
                        limit: Annotated[int,Query(ge=1,le=50)]=50):
        return await invoke(authorization,"list_offline_runs",{"p_workspace":str(workspace_id),"p_thread":str(thread_id) if thread_id else None,"p_limit":limit},list[Run])

    @app.post("/v1/offline/runs",response_model=Run)
    async def submit(body: RunCreate,authorization: Bearer):
        return await invoke(authorization,"submit_offline_run",{"p_workspace":str(body.workspace_id),"p_id":str(body.id),
            "p_thread":str(body.thread_id) if body.thread_id else None,"p_prompt":body.prompt,"p_models":body.models,
            "p_regenerate":str(body.regenerate_id) if body.regenerate_id else None},Run)

    @app.get("/v1/offline/runs/{run_id}",response_model=Run)
    async def read_run(run_id: UUID,authorization: Bearer,workspace_id: UUID):
        return await invoke(authorization,"read_offline_run",{"p_workspace":str(workspace_id),"p_id":str(run_id)},Run)

    @app.post("/v1/offline/runs/{run_id}/cancel",response_model=CancelResult)
    async def cancel(run_id: UUID,body: CancelRequest,authorization: Bearer):
        params={"p_workspace":str(body.workspace_id),"p_id":str(run_id)}
        # Verify ownership of this feature resource before calling the generic cancel RPC.
        await invoke(authorization,"read_offline_run",params,Run)
        if body.model:
            params["p_model"]=body.model
        code=await invoke(authorization,"cancel_offline_lane" if body.model else "cancel_durable_job",params,str)
        return CancelResult(status=code)

    @app.get("/v1/offline/runs/{run_id}/events",response_class=StreamingResponse,
             responses={200:{"content":{"text/event-stream":{}}}})
    async def events(run_id: UUID,authorization: Bearer,workspace_id: UUID,request: Request):
        params={"p_workspace":str(workspace_id),"p_id":str(run_id)}
        initial=await invoke(authorization,"read_offline_run",params,Run)
        async def stream():
            current=initial
            previous=None
            try:
                async with asyncio.timeout(30):
                    while True:
                        if await request.is_disconnected():
                            return
                        encoded=current.model_dump_json()
                        if encoded!=previous:
                            yield "data: "+encoded+"\n\n"
                            previous=encoded
                        if current.state in TERMINAL:
                            return
                        await asyncio.sleep(0.3)
                        current=await invoke(authorization,"read_offline_run",params,Run)
            except (TimeoutError,HTTPException):
                # No terminal success is fabricated. The caller may reconnect and read durable state.
                yield "event: unavailable\ndata: "+json.dumps({"code":"STREAM_INTERRUPTED"})+"\n\n"
        return StreamingResponse(stream(),media_type="text/event-stream",headers={"Cache-Control":"no-store","X-Accel-Buffering":"no"})

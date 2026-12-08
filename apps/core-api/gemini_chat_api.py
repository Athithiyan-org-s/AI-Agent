"""Caller-scoped Gemini queue, history, cancellation, and verified answer release."""
import asyncio
import os
import hmac
from uuid import UUID
import httpx
from fastapi import HTTPException, Request
from pydantic import TypeAdapter, ValidationError
from offline_api import Bearer,rpc
from run_events import DurableRunEvents
from gemini_chat_contracts import (AgentAdvance, AgentList, AgentRead, AgentStart, Command, Compare, Continue, RunAction,
                                   ContextPreview, ContextSubmit, GeminiContextPreview,
                                   GeminiAgentView, GeminiRun, ListRuns, Regenerate, Submit, caller_allowed)
from gemini_context import build_preview
from gemini_agent import agent_prompt, continuation_prompt, output_limit, read_agent, root_manifest

COMMAND=TypeAdapter(Command)

def install_gemini_chat_routes(app,credentials,authenticated_user,client):
    streams = DurableRunEvents()
    @app.post("/v1/gemini/chats",response_model=GeminiRun | list[GeminiRun] | GeminiAgentView | GeminiContextPreview | dict)
    async def gemini_chats(request: Request,authorization: Bearer):
        if request.headers.get("content-type","").split(";",1)[0].strip().lower()!="application/json":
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
            raise HTTPException(400,"Invalid Gemini chat command") from None
        return await execute(body, authorization)

    @app.get("/v1/gemini/chats/{run_id}/events", include_in_schema=False)
    async def gemini_events(run_id: UUID, workspace_id: UUID, request: Request, authorization: Bearer):
        async def load():
            return await execute(RunAction(operation="read", workspace_id=workspace_id, id=run_id), authorization)
        return await streams.response(request, workspace_id, run_id, load, gemini=True)

    async def execute(body: Command, authorization):
        origin,headers=credentials(authorization)
        params={"p_workspace":str(body.workspace_id)}
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                actor=await authenticated_user(upstream,headers)
                def bind(row, identifier=None):
                    if (row.workspace_id, row.actor_id) != (body.workspace_id, actor):
                        raise HTTPException(502, "Invalid Gemini scope")
                    if identifier is not None and row.id != identifier:
                        raise HTTPException(502, "Invalid Gemini identity")
                    return row

                async def read(identifier):
                    return bind(await rpc(upstream, headers, "read_gemini_chat",
                                          {**params, "p_id": str(identifier)}, GeminiRun), identifier)
                async def submit(identifier, prompt, maximum):
                    data = bind(await rpc(upstream, headers, "submit_gemini_chat", {
                        **params, "p_id": str(identifier), "p_prompt": prompt,
                        "p_max_output": maximum}, GeminiRun), identifier)
                    if (data.prompt, data.max_output) != (prompt, maximum):
                        raise HTTPException(502, "Invalid Gemini request binding")
                    return data

                if isinstance(body, (ContextPreview, ContextSubmit)):
                    if not caller_allowed(actor, body.workspace_id):
                        raise HTTPException(403, "Gemini execution not authorized")
                    preview = await build_preview(upstream, headers, body, actor)
                    if isinstance(body, ContextPreview):
                        return preview
                    if not hmac.compare_digest(preview.digest, body.digest):
                        raise HTTPException(409, "Context changed; preview again before confirming")
                    if await authenticated_user(upstream, headers) != actor or not caller_allowed(actor, body.workspace_id):
                        raise HTTPException(403, "Gemini execution not authorized")
                    # Confirmation copies the exact user-approved prompt into
                    # the existing durable request; no new credential or effect.
                    result = await submit(body.id, preview.prompt, preview.max_output)
                    if result.model_id != preview.model_id:
                        raise HTTPException(409, "Gemini model configuration changed")
                    return result

                if isinstance(body, (ListRuns, AgentList)):
                    rows=await rpc(upstream,headers,"list_gemini_chats",params,list[GeminiRun])
                    if len(rows)>10 or len({row.id for row in rows})!=len(rows):
                        raise HTTPException(502,"Invalid Gemini history")
                    rows = [bind(row) for row in rows]
                    return [row for row in rows if root_manifest(row) is not None] if isinstance(body, AgentList) else rows
                if isinstance(body, AgentRead):
                    return await read_agent(await read(body.root_id), read)
                if isinstance(body, (AgentStart, AgentAdvance)):
                    if not caller_allowed(actor, body.workspace_id):
                        raise HTTPException(403, "Gemini execution not authorized")
                    if isinstance(body, AgentStart):
                        prompt = agent_prompt(body.id, body.task, body.max_output, "draft", [])
                        root = await submit(body.id, prompt, output_limit(body.max_output, "draft"))
                        return await read_agent(root, read)
                    root = await read(body.root_id)
                    if root.model_id != os.getenv("AI_GEMINI_MODEL_ID"):
                        raise HTTPException(409, "Agent model configuration changed")
                    view = await read_agent(root, read)
                    target = next(stage for stage in view.stages if stage.role == body.stage)
                    if target.run is not None:
                        return view
                    if view.next_stage != body.stage:
                        raise HTTPException(409, "Agent dependency not released")
                    dependencies = []
                    for stage in view.stages:
                        if stage.role == body.stage:
                            break
                        if stage.run is None or stage.run.answer_state != "available":
                            raise HTTPException(409, "Agent dependency not released")
                        dependencies.append((stage.role, stage.run))
                    prompt = agent_prompt(root.id, view.task, view.max_output, body.stage, dependencies)
                    await submit(target.id, prompt, output_limit(view.max_output, body.stage))
                    return await read_agent(root, read)
                if isinstance(body, Compare):
                    # Comparison is a read-only operation on independently
                    # settled responses, never a second provider invocation.
                    results = []
                    for identifier in body.ids:
                        row = await read(identifier)
                        if row.answer_state != "available":
                            raise HTTPException(409, "Comparison requires released answers")
                        results.append(row)
                    return results
                if isinstance(body, (Submit, Regenerate, Continue)):
                    if not caller_allowed(actor, body.workspace_id):
                        raise HTTPException(403, "Gemini execution not authorized")
                    if isinstance(body, Regenerate):
                        source = await read(body.source_id)
                        if source.state not in {"succeeded", "failed", "cancelled"} or source.answer_state == "accounting_pending":
                            raise HTTPException(409, "Source run is not settled")
                        prompt, maximum = source.prompt, source.max_output
                    elif isinstance(body, Continue):
                        source = await read(body.source_id)
                        prompt, maximum = continuation_prompt(source, body.prompt), body.max_output
                    else:
                        prompt, maximum = body.prompt, body.max_output
                    # Each request remains explicitly consented, independently
                    # queued and independently subject to verified-cost release.
                    return await submit(body.id, prompt, maximum)
                data = await read(body.id)
                params["p_id"] = str(body.id)
                if body.operation=="cancel":
                    status=await rpc(upstream,headers,"cancel_durable_job",params,str)
                    if status not in {"CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"}:
                        raise HTTPException(502,"Invalid cancellation status")
                    return {"status":status}
                if body.operation=="forget":
                    return {"removed":await rpc(upstream,headers,"forget_gemini_chat",params,bool)}
                return data
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Gemini chat unavailable") from None

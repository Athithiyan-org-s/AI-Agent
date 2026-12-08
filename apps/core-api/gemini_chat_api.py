"""Caller-scoped Gemini queue, history, cancellation, and verified answer release."""
import asyncio
import httpx
from fastapi import HTTPException, Request
from pydantic import TypeAdapter, ValidationError
from offline_api import Bearer,rpc
from gemini_chat_contracts import Command, Compare, GeminiRun, ListRuns, Regenerate, Submit, caller_allowed

COMMAND=TypeAdapter(Command)

def install_gemini_chat_routes(app,credentials,authenticated_user,client):
    @app.post("/v1/gemini/chats",response_model=GeminiRun | list[GeminiRun] | dict)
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
                if isinstance(body,ListRuns):
                    rows=await rpc(upstream,headers,"list_gemini_chats",params,list[GeminiRun])
                    if len(rows)>10 or len({row.id for row in rows})!=len(rows):
                        raise HTTPException(502,"Invalid Gemini history")
                    return [bind(row) for row in rows]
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
                if isinstance(body, (Submit, Regenerate)):
                    if not caller_allowed(actor, body.workspace_id):
                        raise HTTPException(403, "Gemini execution not authorized")
                    if isinstance(body, Regenerate):
                        source = await read(body.source_id)
                        if source.state not in {"succeeded", "failed", "cancelled"} or source.answer_state == "accounting_pending":
                            raise HTTPException(409, "Source run is not settled")
                        prompt, maximum = source.prompt, source.max_output
                    else:
                        prompt, maximum = body.prompt, body.max_output
                    # A fresh, explicit request uses the existing SQL
                    # idempotency, connection, capacity and billing gates.
                    # Regeneration does not overwrite the original run.
                    data = bind(await rpc(upstream, headers, "submit_gemini_chat", {
                        **params, "p_id": str(body.id), "p_prompt": prompt,
                        "p_max_output": maximum}, GeminiRun), body.id)
                    if (data.prompt, data.max_output) != (prompt, maximum):
                        raise HTTPException(502, "Invalid Gemini request binding")
                    return data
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

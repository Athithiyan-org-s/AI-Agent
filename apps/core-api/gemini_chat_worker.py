"""Dedicated fenced Gemini chat worker; no automatic retry or paid fallback."""
import asyncio
import json
import logging
import os
import re
import signal
from uuid import uuid4

import httpx
from durable_worker import DurableWorker, JobCommitted, JobFailure, JobOutcomeUnknown, WorkerRPC, WorkerStore
from gemini_chat_contracts import Context, caller_allowed, enabled, read_profile
from gemini_live_worker import _configuration, dispatch
from gemini_runtime import _live_scope
from provider_contracts import CredentialReference, ExecutionRequest, Message, ModelCapabilities, ModelReference
from provider_routing import RouteCandidate, RouteTarget
from provider_runtime import RuntimeErrorCode

class GeminiChatRPC(WorkerRPC):
    _names=WorkerRPC._names | {"read_gemini_chat_context","hold_gemini_chat_answer","purge_expired_gemini_chats"}

def make_handler(rpc,store,worker_id):
    async def handle(job):
        if not caller_allowed(job.actor_id,job.workspace_id) or job.resource_id!=job.id:
            raise JobFailure("LIVE_EXECUTION_DISABLED")
        binding=store.binding(job,worker_id)
        try:
            context=Context.model_validate_json(await rpc("read_gemini_chat_context",binding))
            if (context.id,context.workspace_id,context.actor_id)!=(job.id,job.workspace_id,job.actor_id):
                raise ValueError("Context mismatch")
            profile=read_profile(context)
        except Exception:
            raise JobFailure("GEMINI_EVIDENCE_UNAVAILABLE") from None
        credential=CredentialReference(account_id=context.account.account_id,
            credential_id=context.account.credential_id,provider_id="gemini")
        model=ModelReference(provider_id="gemini",model_id=context.model_id)
        request=ExecutionRequest(request_id=job.id,workspace_id=job.workspace_id,user_id=job.actor_id,
            model=model,credential=credential,messages=(Message(role="user",content=context.prompt),),
            max_output_tokens=context.max_output,timeout_seconds=30)
        candidate=RouteCandidate(target=RouteTarget(model=model,credential=credential),
            request_id=job.id,workspace_id=job.workspace_id,user_id=job.actor_id,
            account=context.account,evidence=context.evidence,
            capabilities=ModelCapabilities(text_input=True,text_output=True,streaming=True,
                output_token_limit=context.catalog_output_limit),
            input_tokens_upper_bound=profile.input_tokens_upper_bound,context_window=profile.context_window,
            remaining_requests=context.remaining_requests,health="healthy",
            observed_at=context.health.observed_at,priority=0)
        if not _live_scope(request,candidate):
            raise JobFailure("LIVE_EXECUTION_DISABLED")
        committed=False
        mark_attempted=False
        marked=False
        hold_attempted=False
        async def before_dispatch():
            nonlocal mark_attempted, marked
            if not caller_allowed(job.actor_id,job.workspace_id):
                raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")
            mark_attempted=True
            marked=await store.mark_effect(job,worker_id)
            if not marked:
                raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")
        async def hold(answer,reason,usage):
            nonlocal committed, hold_attempted
            hold_attempted=True
            status=json.loads(await rpc("hold_gemini_chat_answer",{**binding,
                "p_answer":answer,"p_finish":reason,"p_input":usage.input_tokens,
                "p_output":usage.output_tokens,"p_total":usage.total_tokens}))
            if status!="SUCCEEDED":
                raise RuntimeErrorCode("ACCOUNTING_PENDING")
            committed=True
        try:
            result=await dispatch(request,candidate,{context.health.scope:context.health},
                before_dispatch=before_dispatch,hold_answer=hold)
        except RuntimeErrorCode as error:
            if committed:
                raise JobCommitted() from None
            code=error.code
        else:
            if committed:
                raise JobCommitted()
            code=result.code
        if (mark_attempted and not marked) or (hold_attempted and not committed):
            raise JobOutcomeUnknown()
        raise JobFailure(code if isinstance(code,str) and re.fullmatch(r"[A-Z][A-Z0-9_]{0,63}",code)
                         else "GEMINI_EXECUTION_UNAVAILABLE")
    return handle

async def main():
    if not enabled() or os.getenv("PYTHON_GEMINI_LIVE_EXECUTION_ENABLED")!="true":
        raise RuntimeError("Gemini durable execution disabled")
    origin,key=_configuration()
    stop=asyncio.Event()
    loop=asyncio.get_running_loop()
    for sig in (signal.SIGTERM,signal.SIGINT):
        try:
            loop.add_signal_handler(sig,stop.set)
        except NotImplementedError:
            signal.signal(sig,lambda *_:loop.call_soon_threadsafe(stop.set))
    async with httpx.AsyncClient(base_url=origin,headers={"apikey":key,"Authorization":"Bearer "+key},
                                trust_env=False,follow_redirects=False,timeout=10,verify=True) as client:
        rpc=GeminiChatRPC(client)
        store=WorkerStore(rpc)
        worker_id=uuid4()
        worker=DurableWorker(store,{"gemini_chat":make_handler(rpc,store,worker_id)},
            lease_seconds=45,worker_id=worker_id)
        logging.getLogger("thinkframe.worker").info("Gemini durable worker started")
        await worker.serve(stop)

if __name__=="__main__":
    asyncio.run(main())

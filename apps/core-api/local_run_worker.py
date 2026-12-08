"""Private, single-slot local AI worker; never calls a hosted model or database."""
import asyncio
import base64
import json
import logging
import os
import re
import signal
from uuid import uuid4

import httpx
from worker_secret import worker_secret
from local_agent import execute_local_plan
from durable_worker import DurableWorker, JobFailure, WorkerRPC, WorkerStore
from local_inference import LocalChatRequest, LocalInference
from local_run_contracts import Context, enabled, local_database


class LocalRPC(WorkerRPC):
    _names = WorkerRPC._names | {"read_local_ai_context","purge_expired_local_ai_runs"}


def connection():
    origin=os.getenv("THINKFRAME_LOCAL_WORKER_SUPABASE_URL","").rstrip("/")
    try:
        key = worker_secret("THINKFRAME_LOCAL_WORKER_SERVICE_ROLE_KEY")
        if not local_database(origin) or not re.fullmatch(r"[A-Za-z0-9_.-]{1,8192}",key):
            raise ValueError
        _,payload,_=key.split(".")
        claims=json.loads(base64.urlsafe_b64decode(payload+"="*(-len(payload)%4)))
        if not isinstance(claims,dict) or claims.get("role")!="service_role":
            raise ValueError
    except Exception:
        raise RuntimeError("Local worker configuration unavailable") from None
    return origin,key


def make_handler(rpc,store,worker_id):
    runtime=LocalInference()
    async def handle(job):
        if not enabled():
            raise JobFailure("LOCAL_DISABLED")
        binding=store.binding(job,worker_id)

        async def read():
            value=Context.model_validate_json(await rpc("read_local_ai_context",binding))
            if (value.id,value.workspace_id,value.actor_id)!=(job.id,job.workspace_id,job.actor_id):
                raise JobFailure("INVALID_LOCAL_CONTEXT")
            return value

        context=await read()
        async def authorize():
            if await read()!=context:
                raise JobFailure("LOCAL_CONTEXT_CHANGED")

        result = await execute_local_plan(runtime, LocalChatRequest(
            workspace_id=job.workspace_id, messages=context.messages,
            max_output_tokens=context.max_output), mode=context.mode, reauthorize=authorize)
        # Existing SQL terminal fencing remains authoritative.
        return result.model_dump(mode="json")
    return handle


async def main():
    if not enabled():
        raise RuntimeError("Local durable execution disabled")
    origin,key=connection()
    stop=asyncio.Event()
    loop=asyncio.get_running_loop()
    for sig in (signal.SIGTERM,signal.SIGINT):
        try:
            loop.add_signal_handler(sig,stop.set)
        except NotImplementedError:
            signal.signal(sig,lambda *_:loop.call_soon_threadsafe(stop.set))
    async with httpx.AsyncClient(base_url=origin,headers={"apikey":key,"Authorization":"Bearer "+key},
                                trust_env=False,follow_redirects=False,timeout=10) as client:
        rpc=LocalRPC(client)
        store=WorkerStore(rpc)
        worker_id=uuid4()
        worker=DurableWorker(store,{"local_chat":make_handler(rpc,store,worker_id)},lease_seconds=30,worker_id=worker_id)
        # Retention is enforced by read/context RPCs. Physical cleanup is an
        # explicit maintenance operation, not a hidden destructive startup step.
        logging.getLogger("thinkframe.worker").info("Local durable worker started")
        await worker.serve(stop)


if __name__=="__main__":
    asyncio.run(main())

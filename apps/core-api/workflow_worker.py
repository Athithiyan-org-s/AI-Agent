"""Independent privileged worker. No provider credentials or outbound tools."""
import asyncio
import base64
import json
import os
import re
import signal
from urllib.parse import urlsplit
from uuid import uuid4

import httpx
from durable_worker import DurableWorker, WorkerRPC, WorkerStore
from workflow_runtime import enabled, make_workflow_handler
from tool_registry import enabled as tools_enabled


class WorkflowRPC(WorkerRPC):
    _names = WorkerRPC._names | {"read_tool_workflow_context"}


def connection():
    origin=os.environ.get("THINKFRAME_WORKFLOW_WORKER_SUPABASE_URL","").rstrip("/")
    key=os.environ.get("THINKFRAME_WORKFLOW_WORKER_SERVICE_ROLE_KEY","")
    try:
        url=urlsplit(origin)
        _=url.port
        if not url.hostname or url.username or url.password or url.path or url.query or url.fragment:
            raise ValueError
        if not (url.scheme=="https" or (url.scheme=="http" and url.hostname in {"localhost","127.0.0.1","::1"})):
            raise ValueError
        if not 1<=len(key)<=8192 or not re.fullmatch(r"[A-Za-z0-9_.-]+",key):
            raise ValueError
        _,payload,_=key.split(".")
        claims=json.loads(base64.urlsafe_b64decode(payload+"="*(-len(payload)%4)))
        if not isinstance(claims,dict) or claims.get("role")!="service_role":
            raise ValueError
    except Exception:
        raise RuntimeError("Workflow worker configuration unavailable") from None
    return origin,key


async def main():
    if not enabled() or not tools_enabled():
        raise RuntimeError("Workflow worker is disabled")
    origin,key=connection()
    stop=asyncio.Event()
    loop=asyncio.get_running_loop()
    for sig in (signal.SIGTERM,signal.SIGINT):
        try:
            loop.add_signal_handler(sig,stop.set)
        except NotImplementedError:
            signal.signal(sig,lambda *_: loop.call_soon_threadsafe(stop.set))
    async with httpx.AsyncClient(base_url=origin,headers={"apikey":key,"Authorization":"Bearer "+key},
                                  trust_env=False,follow_redirects=False,timeout=10) as client:
        rpc=WorkflowRPC(client)
        store=WorkerStore(rpc)
        worker_id=uuid4()
        worker=DurableWorker(store,{"workflow_run":make_workflow_handler(rpc,store,worker_id)},
                             lease_seconds=30,worker_id=worker_id)
        await worker.serve(stop)


if __name__=="__main__":
    asyncio.run(main())

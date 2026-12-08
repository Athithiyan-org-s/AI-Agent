"""Private mTLS gRPC transport over the existing caller-scoped FastAPI service."""
import asyncio
import json
import os
import re
import signal
from pathlib import Path
from urllib.parse import parse_qsl

import grpc
import httpx
import core_pb2 as pb
import core_pb2_grpc as rpc

_UUID = r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
_WORKSPACE = re.compile(rf"/v1/workspaces/{_UUID}(?:/members|/activity|/usage|/gemini-connection)?")
_ORG = re.compile(rf"/v1/organizations/{_UUID}/activity")
_RUN = re.compile(rf"/v1/offline/runs/{_UUID}(?:/events|/cancel)?")
_GEMINI_EVENTS = re.compile(rf"/v1/gemini/chats/{_UUID}/events")
_LOCAL_EVENTS = re.compile(rf"/v1/local/runs/{_UUID}/events")
_BEARER = re.compile(r"Bearer [A-Za-z0-9._-]{1,8185}")
_READ = {"/ready", "/v1/profile", "/v1/workspaces", "/v1/dashboard/summary",
         "/v1/models", "/v1/models/detail", "/v1/models/preferences",
         "/v1/offline/threads", "/v1/offline/runs"}
_POST = {"/v1/workspaces", "/v1/knowledge", "/v1/agents", "/v1/tools/execute", "/v1/workflows", "/v1/workflow-schedules", "/v1/approvals", "/v1/models/preferences",
         "/v1/offline/threads", "/v1/offline/runs"}


def route_allowed(method: str, path: str) -> bool:
    if method == "GET":
        if _GEMINI_EVENTS.fullmatch(path):
            return os.getenv("THINKFRAME_GRPC_GEMINI_CHAT_ENABLED") == "true"
        if path == "/v1/local/status" or _LOCAL_EVENTS.fullmatch(path):
            return os.getenv("THINKFRAME_GRPC_LOCAL_AI_ENABLED") == "true"
        return (path in _READ or _WORKSPACE.fullmatch(path) is not None
                or _ORG.fullmatch(path) is not None
                or (_RUN.fullmatch(path) is not None and not path.endswith("/cancel")))
    if os.getenv("THINKFRAME_GRPC_WRITES_ENABLED") != "true":
        return False
    if method in ("PUT","DELETE") and _WORKSPACE.fullmatch(path) is not None and path.endswith("/gemini-connection"):
        return os.getenv("THINKFRAME_GRPC_GEMINI_CONNECTION_ENABLED") == "true"
    if method == "POST":
        if path == "/v1/gemini/chats":
            return os.getenv("THINKFRAME_GRPC_GEMINI_CHAT_ENABLED") == "true"
        if path in {"/v1/local/chat","/v1/local/chat-stream","/v1/local/context-chat","/v1/local/runs"}:
            return os.getenv("THINKFRAME_GRPC_LOCAL_AI_ENABLED") == "true"
        return path in _POST or (_RUN.fullmatch(path) is not None and path.endswith("/cancel"))
    if method == "PATCH":
        return path == "/v1/profile" or re.fullmatch(rf"/v1/workspaces/{_UUID}(?:/members)?", path) is not None
    return method == "DELETE" and re.fullmatch(rf"/v1/workspaces/{_UUID}/members", path) is not None


class CoreBridge(rpc.CoreTransportServicer):
    def __init__(self, client):
        self.client = client

    async def Exchange(self, request, context):
        # Mutual TLS authenticates the service; a distinct caller bearer is
        # still required by the domain API. Do not log request data.
        identities = context.auth_context().get("x509_common_name", [])
        if b"thinkframe-gateway" not in identities:
            await context.abort(grpc.StatusCode.PERMISSION_DENIED, "Invalid service identity")
        if not route_allowed(request.method, request.path):
            await context.abort(grpc.StatusCode.PERMISSION_DENIED, "Route unavailable")
        if request.path != "/ready" and not _BEARER.fullmatch(request.bearer):
            await context.abort(grpc.StatusCode.UNAUTHENTICATED, "Caller required")
        if request.path == "/ready" and request.bearer:
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Unexpected caller")
        stream = bool((_RUN.fullmatch(request.path) and request.path.endswith("/events"))
                      or _GEMINI_EVENTS.fullmatch(request.path) or _LOCAL_EVENTS.fullmatch(request.path)
                      or (request.method=="POST" and request.path=="/v1/local/chat-stream"))
        if stream != request.event_stream or (stream and os.getenv("THINKFRAME_GRPC_STREAMS_ENABLED") != "true"):
            await context.abort(grpc.StatusCode.PERMISSION_DENIED, "Stream unavailable")
        try:
            if len(request.query) > 2048 or len(request.json_body) > 128 * 1024:
                raise ValueError
            pairs = parse_qsl(request.query, keep_blank_values=True, strict_parsing=True,
                              max_num_fields=16, encoding="utf-8", errors="strict")
            if len({k for k, _ in pairs}) != len(pairs) or any(
                not k or any(ord(c) < 32 or ord(c) == 127 for c in k + v) for k, v in pairs
            ):
                raise ValueError
            if request.method == "GET":
                if request.json_body:
                    raise ValueError
            elif request.query or not isinstance(json.loads(request.json_body), dict):
                raise ValueError
        except (ValueError, UnicodeError, RecursionError):
            await context.abort(grpc.StatusCode.INVALID_ARGUMENT, "Invalid request")
        headers = {"Accept-Encoding": "identity", "Accept": "text/event-stream" if stream else "application/json"}
        if request.bearer:
            headers["Authorization"] = request.bearer
        if request.request_id:
            if not re.fullmatch(r"[0-9a-f]{32}",request.request_id):
                await context.abort(grpc.StatusCode.INVALID_ARGUMENT,"Invalid request identity")
            headers["X-Request-ID"]=request.request_id
        if request.json_body:
            headers["Content-Type"] = "application/json"
        try:
            remaining = context.time_remaining()
            ceiling = 125.0 if request.path == "/v1/local/context-chat" else (85.0 if request.path == "/v1/local/chat-stream" else (70.0 if request.path == "/v1/local/chat" else (35.0 if stream else 30.0)))
            limit = min(ceiling, remaining if remaining is not None else ceiling)
            async with asyncio.timeout(max(0.001, limit)):
                async with self.client.stream(request.method, request.path, params=pairs,
                                              headers=headers, content=request.json_body or None) as response:
                    status = response.status_code
                    content_type = response.headers.get("content-type", "").split(";", 1)[0].strip()
                    if not 200 <= status <= 599 or response.headers.get("content-encoding", "identity") != "identity":
                        await context.abort(grpc.StatusCode.UNAVAILABLE, "Invalid core response")
                    if status < 300 and content_type != ("text/event-stream" if stream else "application/json"):
                        await context.abort(grpc.StatusCode.UNAVAILABLE, "Invalid core media")
                    yield pb.CoreFrame(head=pb.CoreHead(status=status, content_type=content_type))
                    if status >= 300:
                        return
                    total = 0
                    ceiling = 8 * 1024 * 1024 if stream else 2 * 1024 * 1024
                    async for chunk in response.aiter_bytes():
                        total += len(chunk)
                        if total > ceiling:
                            await context.abort(grpc.StatusCode.RESOURCE_EXHAUSTED, "Response exceeds bound")
                        for offset in range(0, len(chunk), 32768):
                            yield pb.CoreFrame(chunk=chunk[offset:offset + 32768])
        except (TimeoutError, httpx.HTTPError):
            await context.abort(grpc.StatusCode.UNAVAILABLE, "Core unavailable")


async def serve():
    if os.getenv("THINKFRAME_GRPC_ENABLED") != "true":
        raise RuntimeError("Private gRPC transport is disabled")
    cert = Path(os.environ["THINKFRAME_GRPC_SERVER_CERT"]).read_bytes()
    key = Path(os.environ["THINKFRAME_GRPC_SERVER_KEY"]).read_bytes()
    ca = Path(os.environ["THINKFRAME_GRPC_CA"]).read_bytes()
    credentials = grpc.ssl_server_credentials(((key, cert),), root_certificates=ca, require_client_auth=True)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, stop.set)
        except NotImplementedError:
            signal.signal(sig, lambda *_: loop.call_soon_threadsafe(stop.set))
    async with httpx.AsyncClient(base_url="http://127.0.0.1:8000", trust_env=False,
                                 follow_redirects=False, timeout=125.0) as client:
        server = grpc.aio.server(maximum_concurrent_rpcs=16, options=[
            ("grpc.max_receive_message_length", 256 * 1024),
            ("grpc.max_send_message_length", 1024 * 1024),
        ])
        rpc.add_CoreTransportServicer_to_server(CoreBridge(client), server)
        if not server.add_secure_port("127.0.0.1:50051", credentials):
            raise RuntimeError("Private gRPC listener unavailable")
        await server.start()
        try:
            await stop.wait()
        finally:
            await server.stop(grace=5)


if __name__ == "__main__":
    asyncio.run(serve())

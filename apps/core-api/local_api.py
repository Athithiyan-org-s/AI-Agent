"""Local-only model path, distinct from strict-free Gemini hosted execution."""
import asyncio
import httpx
from fastapi import HTTPException
from offline_api import Bearer
from local_inference import LocalInference, LocalChatRequest, LocalChatResult, LocalUnavailable, enabled


def install_local_routes(app, credentials, authenticated_user, client):
    runtime = LocalInference()

    @app.post("/v1/local/chat", response_model=LocalChatResult)
    async def local_chat(body: LocalChatRequest, authorization: Bearer):
        if not enabled():
            raise HTTPException(404, "NOT_FOUND")
        origin, headers = credentials(authorization)
        try:
            async with asyncio.timeout(70), client(origin) as upstream:
                user_id = await authenticated_user(upstream, headers)

                async def authorize():
                    response = await upstream.get("/rest/v1/workspace_members", headers=headers, params={
                        "select": "workspace_id,user_id,role,status",
                        "workspace_id": f"eq.{body.workspace_id}", "user_id": f"eq.{user_id}",
                        "status": "eq.active", "limit": "2",
                    })
                    if response.status_code != 200:
                        raise HTTPException(403, "Forbidden")
                    rows = response.json()
                    if (not isinstance(rows, list) or len(rows) != 1
                        or rows[0].get("workspace_id") != str(body.workspace_id)
                        or rows[0].get("user_id") != str(user_id)
                        or rows[0].get("status") != "active"
                        or rows[0].get("role") not in {"owner", "admin", "manager", "member"}):
                        raise HTTPException(403, "Forbidden")

                await authorize()
                result = await runtime.execute(body)
                await authorize()
                return result
        except (LocalUnavailable, TimeoutError, httpx.HTTPError, ValueError, TypeError, AttributeError):
            raise HTTPException(503, "Local model unavailable") from None

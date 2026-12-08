"""Caller-authenticated API for the fixed low-risk Rust tool registry."""
import asyncio

import httpx
from fastapi import HTTPException
from offline_api import Bearer
from tool_registry import ToolRegistry, ToolRequest, ToolResult, ToolUnavailable, enabled


def install_tool_routes(app, credentials, authenticated_user, client):
    registry = ToolRegistry()

    @app.post("/v1/tools/execute", response_model=ToolResult)
    async def execute_tool(body: ToolRequest, authorization: Bearer):
        if not enabled():
            raise HTTPException(404, "NOT_FOUND")
        origin, headers = credentials(authorization)
        try:
            async with asyncio.timeout(8), client(origin) as upstream:
                user_id = await authenticated_user(upstream, headers)

                async def authorize(workspace_id):
                    response = await upstream.get("/rest/v1/workspace_members", headers=headers, params={
                        "select": "workspace_id,user_id,role,status",
                        "workspace_id": f"eq.{workspace_id}", "user_id": f"eq.{user_id}",
                        "status": "eq.active", "limit": "2",
                    })
                    if response.status_code != 200:
                        raise HTTPException(403, "Forbidden")
                    rows = response.json()
                    if (not isinstance(rows, list) or len(rows) != 1
                        or rows[0].get("workspace_id") != str(workspace_id)
                        or rows[0].get("user_id") != str(user_id)
                        or rows[0].get("status") != "active"
                        or rows[0].get("role") not in {"owner", "admin", "manager", "member"}):
                        raise HTTPException(403, "Forbidden")

                return await registry.execute(body, authorize=authorize)
        except (ToolUnavailable, TimeoutError, httpx.HTTPError, ValueError, TypeError, AttributeError):
            raise HTTPException(503, "Tool unavailable") from None

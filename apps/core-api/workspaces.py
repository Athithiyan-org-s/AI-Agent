"""Read-only workspace contract backed by the caller's Supabase RLS session."""

from typing import Literal
from uuid import UUID

import httpx
from pydantic import BaseModel, TypeAdapter


class Workspace(BaseModel):
    id: UUID
    name: str
    kind: Literal["personal", "organization"]
    organization_id: UUID | None
    created_at: str


class Membership(BaseModel):
    workspace_id: UUID
    role: Literal["owner", "admin", "manager", "member", "viewer"]
    status: Literal["active"]
    workspaces: Workspace | None


class ScopedMembership(Membership):
    user_id: UUID


class WorkspaceResponse(BaseModel):
    workspaces: list[Membership]


async def read_workspaces(
    upstream: httpx.AsyncClient, headers: dict[str, str], user_id: UUID
) -> WorkspaceResponse:
    result = await upstream.get(
        "/rest/v1/workspace_members",
        headers={**headers, "Prefer": "count=exact"},
        params={
            "select": "user_id,workspace_id,role,status,workspaces(id,name,kind,organization_id,created_at)",
            "user_id": f"eq.{user_id}",
            "status": "eq.active",
            "order": "workspace_id.asc",
            "limit": "1000",
        },
    )
    result.raise_for_status()
    rows = TypeAdapter(list[ScopedMembership]).validate_python(result.json())
    # Never silently return a partial list when PostgREST's row limit is hit.
    _, separator, total = result.headers.get("Content-Range", "").rpartition("/")
    if not separator or not total.isascii() or not total.isdecimal() or int(total) != len(rows) or len(rows) > 1000:
        raise ValueError("Incomplete workspace list")
    seen: set[UUID] = set()
    memberships = []
    for row in rows:
        if row.user_id != user_id or row.workspace_id in seen:
            raise ValueError("Invalid workspace scope")
        if row.workspaces is not None and row.workspaces.id != row.workspace_id:
            raise ValueError("Invalid workspace relation")
        seen.add(row.workspace_id)
        memberships.append(Membership.model_validate(row.model_dump(exclude={"user_id"})))
    return WorkspaceResponse(workspaces=memberships)

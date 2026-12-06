"""Read-only workspace contract backed by the caller's Supabase RLS session."""

from typing import Literal
from uuid import UUID

import httpx
from fastapi import HTTPException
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


class WorkspaceDetail(BaseModel):
    id: UUID
    name: str
    kind: Literal["personal", "organization"]
    organization_id: UUID | None
    created_by: UUID
    updated_at: str


class OrganizationSummary(BaseModel):
    id: UUID
    name: str
    slug: str


class WorkspaceDetailResponse(BaseModel):
    workspace: WorkspaceDetail
    organization: OrganizationSummary | None


class MemberSummary(BaseModel):
    id: UUID
    user_id: UUID
    role: Literal["owner", "admin", "manager", "member", "viewer"]
    status: Literal["active", "pending", "suspended", "revoked"]
    joined_at: str | None


class ScopedMemberSummary(MemberSummary):
    workspace_id: UUID


class MembersResponse(BaseModel):
    members: list[MemberSummary]


def workspace_uuid(value: str, status: int, detail: str) -> UUID:
    try:
        parsed = UUID(value)
    except ValueError:
        raise HTTPException(status, detail) from None
    if str(parsed) != value.lower():
        raise HTTPException(status, detail)
    return parsed


def single_row(result: httpx.Response, status: int, detail: str):
    if not result.is_success:
        raise HTTPException(status, detail)
    rows = result.json()
    if not isinstance(rows, list) or len(rows) > 1:
        raise ValueError("Invalid single row")
    return rows[0] if rows else None


async def read_workspace_detail(upstream: httpx.AsyncClient, headers: dict[str, str], workspace_id: UUID) -> WorkspaceDetailResponse:
    # The caller's token and existing workspace/organization RLS determine visibility.
    result = await upstream.get("/rest/v1/workspaces", headers=headers, params={
        "select": "id,name,kind,organization_id,created_by,updated_at",
        "id": f"eq.{workspace_id}", "limit": "2",
    })
    row = single_row(result, 404, "Workspace not found")
    if row is None:
        raise HTTPException(404, "Workspace not found")
    workspace = WorkspaceDetail.model_validate(row)
    if workspace.id != workspace_id:
        raise ValueError("Workspace identity mismatch")
    organization = None
    if workspace.kind == "organization":
        if workspace.organization_id is None:
            raise HTTPException(404, "Organization not found")
        result = await upstream.get("/rest/v1/organizations", headers=headers, params={
            "select": "id,name,slug", "id": f"eq.{workspace.organization_id}", "limit": "2",
        })
        row = single_row(result, 500, "Organization settings unavailable")
        if row is None:
            raise HTTPException(404, "Organization not found")
        organization = OrganizationSummary.model_validate(row)
        if organization.id != workspace.organization_id:
            raise ValueError("Organization identity mismatch")
    elif workspace.organization_id is not None:
        raise ValueError("Unexpected organization")
    return WorkspaceDetailResponse(workspace=workspace, organization=organization)


async def read_workspace_members(upstream: httpx.AsyncClient, headers: dict[str, str], workspace_id: UUID, user_id: UUID) -> MembersResponse:
    # Match the existing owner/admin-only read contract, in addition to RLS.
    membership = await upstream.get("/rest/v1/workspace_members", headers=headers, params={
        "select": "workspace_id,user_id,role,status", "workspace_id": f"eq.{workspace_id}",
        "user_id": f"eq.{user_id}", "status": "eq.active", "limit": "2",
    })
    actor = single_row(membership, 403, "Forbidden")
    if (not isinstance(actor, dict) or actor.get("workspace_id") != str(workspace_id)
            or actor.get("user_id") != str(user_id) or actor.get("status") != "active"
            or actor.get("role") not in ("owner", "admin")):
        raise HTTPException(403, "Forbidden")
    result = await upstream.get("/rest/v1/workspace_members", headers={**headers, "Prefer": "count=exact"}, params={
        "select": "id,workspace_id,user_id,role,status,joined_at", "workspace_id": f"eq.{workspace_id}",
        "limit": "1000", "order": "id.asc",
    })
    if not result.is_success:
        raise HTTPException(500, "Unavailable")
    rows = TypeAdapter(list[ScopedMemberSummary]).validate_python(result.json())
    _, separator, total = result.headers.get("Content-Range", "").rpartition("/")
    if not separator or not total.isascii() or not total.isdecimal() or int(total) != len(rows) or len(rows) > 1000:
        raise ValueError("Incomplete member list")
    ids: set[UUID] = set()
    users: set[UUID] = set()
    still_authorized = False
    members = []
    for row in rows:
        if row.workspace_id != workspace_id or row.id in ids or row.user_id in users:
            raise ValueError("Invalid member scope")
        ids.add(row.id)
        users.add(row.user_id)
        if row.user_id == user_id and row.status == "active" and row.role in ("owner", "admin"):
            still_authorized = True
        members.append(MemberSummary.model_validate(row.model_dump(exclude={"workspace_id"})))
    if not still_authorized:
        raise HTTPException(403, "Forbidden")
    return MembersResponse(members=members)

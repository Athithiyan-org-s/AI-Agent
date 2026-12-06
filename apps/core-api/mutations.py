"""Opt-in user-scoped mutations using existing PostgreSQL authorization."""

import json
from uuid import UUID

import httpx
from fastapi import HTTPException, Request
from pydantic import BaseModel, JsonValue, TypeAdapter
from typing_extensions import TypedDict

MAX_BODY = 65536


class ProfilePatchBody(TypedDict, total=False):
    display_name: str
    preferences: dict[str, object]


class OrganizationBody(TypedDict):
    name: str
    slug: str
    workspaceName: str


def mutation_body_schema(body_type):
    # The streaming reader enforces the byte limit before parsing any JSON.
    schema = TypeAdapter(body_type).json_schema()
    return {"requestBody": {"required": True, "content": {
        "application/json": {"schema": schema}
    }}}


class UpdatedProfile(BaseModel):
    user_id: UUID
    display_name: str | None
    avatar_path: str | None
    preferences: JsonValue
    created_at: str
    updated_at: str


class UpdatedProfileResponse(BaseModel):
    profile: UpdatedProfile


class WorkspaceCreated(BaseModel):
    workspaceId: UUID


def reject_constant(value: str):
    raise ValueError("Invalid JSON constant")


async def read_object(request: Request) -> dict:
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_BODY:
            raise HTTPException(413, "Request body too large")
        body.extend(chunk)
    try:
        data = json.loads(body, parse_constant=reject_constant)
        # Reject lone surrogates and non-finite numbers before forwarding JSON.
        json.dumps(data, ensure_ascii=False, allow_nan=False).encode("utf-8")
    except (ValueError, UnicodeError, RecursionError):
        raise HTTPException(400, "Invalid body") from None
    if not isinstance(data, dict):
        raise HTTPException(400, "Invalid body")
    return data


def profile_patch(body: dict) -> dict:
    patch = {}
    if "display_name" in body:
        name = body["display_name"]
        if not isinstance(name, str) or not name.strip() or len(name.encode("utf-16-le")) // 2 > 120:
            raise HTTPException(400, "Display name must be 1–120 characters.")
        patch["display_name"] = name.strip()
    if "preferences" in body:
        if not isinstance(body["preferences"], dict):
            raise HTTPException(400, "Preferences must be an object.")
        patch["preferences"] = body["preferences"]
    if not patch:
        raise HTTPException(400, "No editable fields.")
    return patch


async def update_profile(upstream: httpx.AsyncClient, headers: dict[str, str], user_id: UUID, body: dict) -> UpdatedProfileResponse:
    patch = profile_patch(body)
    result = await upstream.patch(
        "/rest/v1/profiles",
        params={"user_id": f"eq.{user_id}", "select": "user_id,display_name,avatar_path,preferences,created_at,updated_at"},
        headers={**headers, "Prefer": "return=representation"},
        json=patch,
    )
    if not result.is_success:
        raise HTTPException(400 if result.status_code < 500 else 503, "Profile update failed")
    rows = result.json()
    if not isinstance(rows, list) or len(rows) != 1:
        raise HTTPException(400, "Profile update failed")
    record = UpdatedProfile.model_validate(rows[0])
    if record.user_id != user_id:
        raise HTTPException(502, "Profile update failed")
    return UpdatedProfileResponse(profile=record)


async def create_organization(upstream: httpx.AsyncClient, headers: dict[str, str], body: dict) -> WorkspaceCreated:
    if any(not isinstance(body.get(field), str) for field in ("name", "slug", "workspaceName")):
        raise HTTPException(400, "Invalid input")
    result = await upstream.post(
        "/rest/v1/rpc/create_organization_workspace",
        headers=headers,
        json={
            "p_organization_name": body["name"],
            "p_slug": body["slug"].lower(),
            "p_workspace_name": body["workspaceName"],
        },
    )
    if not result.is_success:
        if result.status_code >= 500:
            raise HTTPException(503, "Organization creation failed.")
        try:
            error = result.json()
        except ValueError:
            error = {}
        duplicate = isinstance(error, dict) and error.get("code") == "23505"
        raise HTTPException(400, "Slug already exists." if duplicate else "Organization creation failed.")
    return WorkspaceCreated(workspaceId=UUID(result.json()))

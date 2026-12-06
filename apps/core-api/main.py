"""Private Python API; Supabase remains the identity and RLS authority."""

import base64
import binascii
import json
import os
from urllib.parse import urlsplit
from uuid import UUID

import httpx
from fastapi import FastAPI, Header, HTTPException, Request
from pydantic import BaseModel, JsonValue, ValidationError

from mutations import UpdatedProfileResponse, WorkspaceCreated, create_organization, read_object, update_profile
from workspaces import WorkspaceResponse, read_workspaces


class Profile(BaseModel):
    user_id: UUID
    display_name: str | None
    avatar_path: str | None
    preferences: JsonValue
    updated_at: str


class ProfileResponse(BaseModel):
    profile: Profile | None


def public_key(key: str) -> bool:
    if key.startswith("sb_publishable_") and len(key) > len("sb_publishable_"):
        return True
    try:
        _, payload, _ = key.split(".")
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        return isinstance(claims, dict) and claims.get("role") == "anon"
    except (ValueError, UnicodeError, binascii.Error):
        return False


def settings() -> tuple[str, str]:
    origin = os.getenv("SUPABASE_URL", "").rstrip("/")
    key = os.getenv("SUPABASE_PUBLIC_KEY", "")
    try:
        url = urlsplit(origin)
        valid = (
            url.hostname
            and not (url.username or url.password or url.path or url.query or url.fragment)
            and (url.scheme == "https" or (url.scheme == "http" and url.hostname in {"localhost", "127.0.0.1", "::1"}))
        )
        # Accessing port also detects malformed or out-of-range ports.
        _ = url.port
    except ValueError:
        valid = False
    if not valid or not public_key(key):
        raise HTTPException(503, "Backend not configured")
    return origin, key


def credentials(authorization: str | None) -> tuple[str, dict[str, str]]:
    parts = (authorization or "").split()
    if len(parts) != 2 or parts[0].lower() != "bearer" or len(parts[1]) > 16384:
        raise HTTPException(401, "Unauthorized")
    origin, key = settings()
    return origin, {"apikey": key, "Authorization": f"Bearer {parts[1]}"}


async def authenticated_user(upstream: httpx.AsyncClient, headers: dict[str, str]) -> UUID:
    user = await upstream.get("/auth/v1/user", headers=headers)
    if user.status_code in (400, 401, 403):
        raise HTTPException(401, "Unauthorized")
    if not user.is_success:
        raise HTTPException(503, "Authentication unavailable")
    identity = user.json()
    if not isinstance(identity, dict) or identity.get("is_anonymous") is True:
        raise HTTPException(401, "Unauthorized")
    if not isinstance(identity.get("id"), str):
        raise ValueError("Invalid upstream identity")
    return UUID(identity["id"])


def create_app(transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    app = FastAPI(title="AI Agent Core API", docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def no_cache(request, call_next):
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response

    def client(origin: str) -> httpx.AsyncClient:
        return httpx.AsyncClient(base_url=origin, transport=transport, timeout=5.0, follow_redirects=False, trust_env=False)

    @app.get("/health")
    async def health():
        return {"status": "healthy", "service": "python-core"}

    @app.get("/ready")
    async def ready():
        origin, key = settings()
        try:
            async with client(origin) as upstream:
                result = await upstream.get("/rest/v1/", headers={"apikey": key, "Accept": "application/openapi+json"})
            if not result.is_success:
                raise HTTPException(503, "Data API unavailable")
        except httpx.HTTPError:
            raise HTTPException(503, "Data API unavailable") from None
        return {"status": "ready"}

    @app.get("/v1/profile", response_model=ProfileResponse)
    async def profile(authorization: str | None = Header(default=None)):
        origin, headers = credentials(authorization)
        try:
            async with client(origin) as upstream:
                user_id = await authenticated_user(upstream, headers)
                result = await upstream.get(
                    "/rest/v1/profiles",
                    headers=headers,
                    params={"select": "user_id,display_name,avatar_path,preferences,updated_at", "user_id": f"eq.{user_id}", "limit": "2"},
                )
                if not result.is_success:
                    raise HTTPException(502, "Profile fetch failed")
                rows = result.json()
                if not isinstance(rows, list) or len(rows) > 1:
                    raise HTTPException(502, "Profile fetch failed")
                if not rows:
                    return ProfileResponse(profile=None)
                record = Profile.model_validate(rows[0])
                if record.user_id != user_id:
                    raise HTTPException(502, "Profile fetch failed")
                return ProfileResponse(profile=record)
        except (httpx.HTTPError, ValueError, TypeError, KeyError, ValidationError):
            raise HTTPException(502, "Profile fetch failed") from None

    @app.get("/v1/workspaces", response_model=WorkspaceResponse)
    async def workspaces(authorization: str | None = Header(default=None)):
        origin, headers = credentials(authorization)
        try:
            async with client(origin) as upstream:
                user_id = await authenticated_user(upstream, headers)
                return await read_workspaces(upstream, headers, user_id)
        except (httpx.HTTPError, ValueError, TypeError, KeyError, ValidationError):
            raise HTTPException(502, "Could not load workspaces") from None

    def require_writes():
        if os.getenv("PYTHON_CORE_WRITES_ENABLED") != "true":
            raise HTTPException(503, "Python writes disabled")

    @app.patch("/v1/profile", response_model=UpdatedProfileResponse)
    async def patch_profile(request: Request, authorization: str | None = Header(default=None)):
        require_writes()
        origin, headers = credentials(authorization)
        try:
            async with client(origin) as upstream:
                user_id = await authenticated_user(upstream, headers)
                return await update_profile(upstream, headers, user_id, await read_object(request))
        except (httpx.HTTPError, ValueError, TypeError, KeyError, ValidationError):
            raise HTTPException(502, "Profile update failed") from None

    @app.post("/v1/workspaces", response_model=WorkspaceCreated, status_code=201)
    async def post_workspace(request: Request, authorization: str | None = Header(default=None)):
        require_writes()
        origin, headers = credentials(authorization)
        try:
            async with client(origin) as upstream:
                await authenticated_user(upstream, headers)
                return await create_organization(upstream, headers, await read_object(request))
        except (httpx.HTTPError, ValueError, TypeError, KeyError, ValidationError):
            raise HTTPException(502, "Organization creation failed.") from None

    return app


app = create_app()

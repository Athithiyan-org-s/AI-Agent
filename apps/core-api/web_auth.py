"""Single-process, loopback-only preview sessions; Supabase owns identity."""

import asyncio
import base64
import binascii
import hashlib
import json
import os
import secrets
import time
from dataclasses import dataclass, field
from urllib.parse import urlsplit
from uuid import UUID

import httpx
from fastapi import HTTPException, Request
from fastapi.responses import Response

SESSION_COOKIE = "tf-preview-session"
CSRF_COOKIE = "tf-preview-csrf"
FLOW_COOKIE = "tf-preview-flow"
SESSION_SECONDS = 8 * 3600
FLOW_SECONDS = 15 * 60
MAX_SESSIONS = 512
LOOPBACK = {"127.0.0.1", "localhost"}


def local_origin(value: str) -> str:
    try:
        url = urlsplit(value)
        if (url.scheme == "http" and url.hostname in LOOPBACK and url.port
                and not (url.username or url.password or url.path or url.query or url.fragment)):
            return value
    except ValueError:
        pass
    raise HTTPException(503, "Preview requires an explicit loopback HTTP origin")


def web_origin() -> str:
    return local_origin(os.getenv("PYTHON_WEB_ORIGIN", "http://127.0.0.1:8010"))


def public_key(key: str) -> bool:
    if key.startswith("sb_publishable_") and len(key) > 15:
        return True
    try:
        _, payload, _ = key.split(".")
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        return isinstance(claims, dict) and claims.get("role") == "anon"
    except (ValueError, UnicodeError, binascii.Error):
        return False


def token(value: object) -> str:
    if not isinstance(value, str) or not 1 <= len(value) <= 16384 or not value.isascii() or any(c.isspace() for c in value):
        raise HTTPException(502, "Invalid authentication response")
    return value


def random_id() -> str:
    return secrets.token_urlsafe(32)


def valid_id(value: str | None) -> bool:
    return bool(value and len(value) == 43 and value.isascii() and all(c.isalnum() or c in "-_" for c in value))


def set_cookie(response: Response, name: str, value: str, age: int) -> None:
    # This application is intentionally HTTP-loopback-only. Never publish it.
    response.set_cookie(name, value, httponly=True, samesite="lax", max_age=age, path="/")


def clear_cookie(response: Response, name: str) -> None:
    response.delete_cookie(name, httponly=True, samesite="lax", path="/")


@dataclass
class Session:
    access: str = field(repr=False)
    refresh: str = field(repr=False)
    refresh_at: float
    expires: float
    user_id: UUID
    recovery: bool = False
    active_workspace: UUID | None = None
    lock: asyncio.Lock = field(default_factory=asyncio.Lock, repr=False)


@dataclass
class Flow:
    verifier: str = field(repr=False)
    recovery: bool
    expires: float


class Auth:
    def __init__(self, transport: httpx.AsyncBaseTransport | None = None):
        self.transport = transport
        self.sessions: dict[str, Session] = {}
        self.flows: dict[str, Flow] = {}

    @staticmethod
    def prune(records: dict) -> None:
        now = time.monotonic()
        for key in [key for key, row in records.items() if row.expires <= now]:
            records.pop(key, None)

    async def call(self, method: str, path: str, *, body=None, bearer=None, params=None) -> dict:
        origin = local_origin(os.getenv("SUPABASE_URL", ""))
        key = os.getenv("SUPABASE_PUBLIC_KEY", "")
        if not public_key(key):
            raise HTTPException(503, "Preview Auth not configured")
        headers = {"apikey": key, "Authorization": "Bearer " + (bearer or key)}
        try:
            async with httpx.AsyncClient(base_url=origin, transport=self.transport, timeout=10,
                                         follow_redirects=False, trust_env=False) as client:
                async with client.stream(method, "/auth/v1" + path, headers=headers, json=body, params=params) as response:
                    if response.status_code in (400, 401, 403, 422):
                        raise HTTPException(401, "Authentication request rejected")
                    if response.status_code == 429:
                        raise HTTPException(429, "Try again later")
                    if not response.is_success:
                        raise HTTPException(503, "Authentication unavailable")
                    data = bytearray()
                    async for chunk in response.aiter_bytes():
                        data.extend(chunk)
                        if len(data) > 128 * 1024:
                            raise HTTPException(502, "Invalid authentication response")
            result = json.loads(data) if data else {}
            if not isinstance(result, dict):
                raise ValueError("not an object")
            return result
        except (httpx.HTTPError, ValueError, UnicodeError):
            raise HTTPException(503, "Authentication unavailable") from None

    async def identity(self, access: str) -> UUID:
        user = await self.call("GET", "/user", bearer=access)
        if not user.get("email_confirmed_at") or user.get("is_anonymous") is True:
            raise HTTPException(401, "A verified account is required")
        try:
            return UUID(user["id"])
        except (KeyError, ValueError, TypeError, AttributeError):
            raise HTTPException(502, "Invalid authentication response") from None

    @staticmethod
    def credentials(data: dict) -> tuple[str, str, float]:
        access, refresh = token(data.get("access_token")), token(data.get("refresh_token"))
        expiry = data.get("expires_in")
        if type(expiry) is not int or not 1 <= expiry <= 86400:
            raise HTTPException(502, "Invalid authentication response")
        return access, refresh, time.monotonic() + max(0, expiry - 30)

    async def start(self, data: dict, *, recovery: bool = False) -> str:
        access, refresh, refresh_at = self.credentials(data)
        user = await self.identity(access)
        self.prune(self.sessions)
        if len(self.sessions) >= MAX_SESSIONS:
            raise HTTPException(503, "Preview session capacity reached")
        identifier = random_id()
        self.sessions[identifier] = Session(access, refresh, refresh_at, time.monotonic() + SESSION_SECONDS, user, recovery)
        return identifier

    async def current(self, request: Request, *, recovery: bool = False) -> Session:
        self.prune(self.sessions)
        identifier = request.cookies.get(SESSION_COOKIE, "")
        session = self.sessions.get(identifier)
        if session is None or session.recovery != recovery:
            raise HTTPException(401, "Sign in required")
        async with session.lock:
            if self.sessions.get(identifier) is not session or session.expires <= time.monotonic():
                raise HTTPException(401, "Sign in required")
            try:
                if time.monotonic() >= session.refresh_at:
                    refreshed = await self.call("POST", "/token", params={"grant_type": "refresh_token"}, body={"refresh_token": session.refresh})
                    session.access, session.refresh, session.refresh_at = self.credentials(refreshed)
                if await self.identity(session.access) != session.user_id:
                    raise HTTPException(401, "Session identity changed")
            except HTTPException as exc:
                if exc.status_code in (401, 502):
                    self.sessions.pop(identifier, None)
                raise
        return session

    def begin_flow(self, recovery: bool) -> tuple[str, dict]:
        self.prune(self.flows)
        if len(self.flows) >= MAX_SESSIONS:
            raise HTTPException(503, "Preview verification capacity reached")
        identifier, verifier = random_id(), random_id()
        self.flows[identifier] = Flow(verifier, recovery, time.monotonic() + FLOW_SECONDS)
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
        return identifier, {"code_challenge": challenge, "code_challenge_method": "s256"}

    async def exchange(self, request: Request, code: str) -> tuple[str, bool]:
        self.prune(self.flows)
        flow = self.flows.pop(request.cookies.get(FLOW_COOKIE, ""), None)
        if flow is None or not 1 <= len(code) <= 1024:
            raise HTTPException(401, "Verification expired; request a new link")
        data = await self.call("POST", "/token", params={"grant_type": "pkce"}, body={"auth_code": code, "code_verifier": flow.verifier})
        return await self.start(data, recovery=flow.recovery), flow.recovery

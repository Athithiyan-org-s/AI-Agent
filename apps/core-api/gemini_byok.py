"""User-owned Gemini credential management; no live provider calls."""

import asyncio
import json
import os
import re
from datetime import datetime
from typing import Annotated, Literal
from urllib.parse import unquote, urlsplit
from uuid import UUID

from fastapi import HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, SecretStr, ValidationError

_SQL = "select private.manage_ai_gemini_owner_connection($1::uuid,$2::uuid,$3::text,$4::integer,$5::text,$6::text)"
KEY_PATTERN = r"^[!-~]+$"
MODEL_PATTERN = r"^models/[a-zA-Z0-9._-]+$"
MAX_BODY = 8192
MAX_REVISION = 2147483647


class GeminiConnectionStatus(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    state: Literal["disconnected", "pending_verification", "credential_verified", "verification_expired"]
    revision: Annotated[int, Field(ge=0, le=MAX_REVISION)]
    model_id: str | None
    updated_at: str | None
    verified_until: str | None
    inference_enabled: Literal[False]


def require_enabled():
    if os.getenv("PYTHON_GEMINI_BYOK_ENABLED") != "true":
        raise HTTPException(404, "NOT_FOUND")


def request_schema(action: str):
    properties = {"revision": {"type": "integer", "minimum": 0, "maximum": MAX_REVISION}}
    required = ["revision"]
    if action == "save":
        properties["api_key"] = {"type": "string", "minLength": 16, "maxLength": 4096, "writeOnly": True, "format": "password"}
        required.append("api_key")
    return {"requestBody": {"required": True, "content": {"application/json": {"schema": {
        "type": "object", "additionalProperties": False, "properties": properties, "required": required,
    }}}}}


def _unique_object(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError("Duplicate input field")
        result[key] = value
    return result


async def read_mutation(request: Request, action: str) -> tuple[int, SecretStr | None]:
    if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/json":
        raise HTTPException(400, "INVALID_CONNECTION_REQUEST")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_BODY:
            raise HTTPException(413, "INVALID_CONNECTION_REQUEST")
        data.extend(chunk)
    try:
        body = json.loads(data, object_pairs_hook=_unique_object)
        expected = {"revision", "api_key"} if action == "save" else {"revision"}
        if type(body) is not dict or set(body) != expected:
            raise ValueError("Invalid fields")
        rev = body["revision"]
        key = body.get("api_key")
        if type(rev) is not int or not 0 <= rev <= MAX_REVISION:
            raise ValueError("Invalid revision")
        if action == "save" and (type(key) is not str or not 16 <= len(key) <= 4096 or re.fullmatch(KEY_PATTERN, key) is None):
            raise ValueError("Invalid key")
        return rev, SecretStr(key) if key is not None else None
    except (ValueError, UnicodeError, RecursionError, TypeError):
        raise HTTPException(400, "INVALID_CONNECTION_REQUEST") from None


def connection_options(dsn: str) -> dict:
    parsed = urlsplit(dsn)
    username = unquote(parsed.username or "")
    if (parsed.scheme not in ("postgres", "postgresql") or not parsed.hostname
            or re.fullmatch(r"[a-zA-Z0-9.-]+", parsed.hostname) is None
            or re.fullmatch(r"thinkframe_byok_login(?:_[a-z0-9_]+)?(?:\.[a-z0-9]+)?", username) is None
            or not parsed.password or parsed.query or parsed.fragment
            or re.fullmatch(r"/[a-zA-Z0-9_-]+", parsed.path) is None):
        raise ValueError("Invalid BYOK connection")
    return {"host": parsed.hostname, "port": parsed.port or 5432, "user": username,
            "password": unquote(parsed.password), "database": parsed.path[1:],
            "ssl": "verify-full", "timeout": 3, "command_timeout": 5,
            "statement_cache_size": 0, "server_settings": {"application_name": "thinkframe_byok_writer"}}


async def _query(user, workspace, action, revision, model, key):
    import asyncpg

    connection = await asyncpg.connect(**connection_options(os.environ["AI_GEMINI_BYOK_DSN"]))
    try:
        if key is not None:
            # Fail before the key reaches SQL if parameter logging is unsafe.
            # Deployment review also verifies database/audit/proxy log settings.
            safe = await connection.fetchval("""
                select current_setting('log_parameter_max_length',true)='0'
                   and current_setting('log_parameter_max_length_on_error',true)='0'
                   and coalesce(current_setting('pgaudit.log_parameter',true),'off')='off'
            """)
            if safe is not True:
                raise ValueError("Unsafe database parameter logging")
        return await connection.fetchval(_SQL, user, workspace, action, revision, model,
                                         key.get_secret_value() if key is not None else None)
    finally:
        await connection.close(timeout=1)


def _timestamp(value):
    if value is None:
        return
    if datetime.fromisoformat(value).utcoffset() is None:
        raise ValueError("Invalid timestamp")


async def manage(user: UUID, workspace: UUID, action: str,
                 revision: int | None = None, key: SecretStr | None = None) -> GeminiConnectionStatus:
    require_enabled()
    model = None
    if action == "save":
        model = os.getenv("AI_GEMINI_MODEL_ID", "")
        if len(model) > 200 or re.fullmatch(MODEL_PATTERN, model) is None:
            raise HTTPException(503, "GEMINI_MODEL_NOT_CONFIGURED")
    try:
        async with asyncio.timeout(10):
            result = await _query(user, workspace, action, revision, model, key)
    except Exception as error:
        code = getattr(error, "sqlstate", None)
        if code == "P0002":
            raise HTTPException(409, "CONNECTION_CHANGED") from None
        if code == "P0003":
            raise HTTPException(429, "CONNECTION_COOLDOWN") from None
        raise HTTPException(503, "CONNECTION_UNAVAILABLE") from None
    if result is None:
        raise HTTPException(403, "FORBIDDEN")
    try:
        if type(result) is str:
            if len(result) > 4096:
                raise ValueError("Invalid status")
            result = json.loads(result, object_pairs_hook=_unique_object)
        status = GeminiConnectionStatus.model_validate(result)
        _timestamp(status.updated_at)
        _timestamp(status.verified_until)
        if (status.revision == 0 and (status.state != "disconnected" or status.model_id is not None or status.updated_at is not None)
                or status.revision > 0 and (status.updated_at is None or status.model_id is None or len(status.model_id) > 200
                    or re.fullmatch(MODEL_PATTERN, status.model_id) is None)
                or (status.state == "credential_verified") != (status.verified_until is not None)
                or action == "save" and (status.revision != revision + 1 or status.state != "pending_verification" or status.model_id != model)
                or action == "disconnect" and status.state != "disconnected"):
            raise ValueError("Invalid status")
        return status
    except (ValueError, TypeError, ValidationError, RecursionError):
        raise HTTPException(503, "CONNECTION_UNAVAILABLE") from None

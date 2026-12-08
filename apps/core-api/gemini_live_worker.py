"""Concrete, private quota RPC adapter for the Gemini dispatch worker."""
import base64
import json
import os
import re
from urllib.parse import urlsplit

import httpx
from gemini_runtime import execute_claimed_gemini
from provider_runtime import RuntimeErrorCode

_NAMES = frozenset({"reserve_ai_scoped_execution", "transition_ai_free_execution"})


def _configuration():
    origin = os.getenv("THINKFRAME_GEMINI_WORKER_SUPABASE_URL", "").rstrip("/")
    key = os.getenv("THINKFRAME_GEMINI_WORKER_SERVICE_ROLE_KEY", "")
    try:
        parsed = urlsplit(origin)
        _ = parsed.port
        if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
                or parsed.path or parsed.query or parsed.fragment
                or not re.fullmatch(r"[A-Za-z0-9_.-]{1,8192}", key)):
            raise ValueError
        _, payload, _ = key.split(".")
        claims = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if not isinstance(claims, dict) or claims.get("role") != "service_role":
            raise ValueError
    except Exception:
        raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED") from None
    return origin, key


class GeminiQuotaRPC:
    def __init__(self, client: httpx.AsyncClient):
        self._client = client

    async def call(self, name: str, parameters: dict[str, object]) -> str:
        if name not in _NAMES:
            raise RuntimeErrorCode("INVALID_REQUEST")
        async with self._client.stream("POST", "/rest/v1/rpc/" + name, json=parameters) as response:
            if response.status_code != 200:
                raise RuntimeErrorCode("QUOTA_OUTCOME_UNKNOWN")
            raw = bytearray()
            async for chunk in response.aiter_bytes():
                if len(raw) + len(chunk) > 1024:
                    raise RuntimeErrorCode("QUOTA_OUTCOME_UNKNOWN")
                raw.extend(chunk)
        result = json.loads(raw)
        if type(result) is not str or not re.fullmatch(r"[A-Z_]{1,80}", result):
            raise RuntimeErrorCode("QUOTA_OUTCOME_UNKNOWN")
        return result


async def dispatch(request, candidate, health, *, cancel=None):
    """Trusted worker call. Candidate/health must be server-resolved, never user JSON."""
    if os.getenv("PYTHON_GEMINI_LIVE_EXECUTION_ENABLED") != "true":
        raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")
    origin, key = _configuration()
    async with httpx.AsyncClient(base_url=origin,
        headers={"apikey": key, "Authorization": "Bearer " + key},
        trust_env=False, follow_redirects=False, timeout=5, verify=True) as client:
        return await execute_claimed_gemini(request, candidate, health,
            rpc=GeminiQuotaRPC(client), cancel=cancel)

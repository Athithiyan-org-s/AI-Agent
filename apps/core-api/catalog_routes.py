"""Private operator-only, opt-in discovery routes. No inference transport."""

import hashlib
import hmac
import os

import httpx
from fastapi import APIRouter, Header, HTTPException

from gemini_catalog import GeminiCatalog, GeminiCatalogError, discover_gemini_catalog
from openrouter_catalog import OpenRouterCatalog, OpenRouterCatalogError, discover_openrouter_catalog


def require_catalog_operator(authorization: str | None) -> None:
    secret = os.getenv("AI_CATALOG_REFRESH_SECRET", "")
    if not 32 <= len(secret) <= 1017 or not authorization or len(authorization) > 1024:
        raise HTTPException(401, "UNAUTHORIZED")

    def digest(value: str) -> bytes:
        return hashlib.sha256(value.encode()).digest()

    if not hmac.compare_digest(digest(authorization), digest("Bearer " + secret)):
        raise HTTPException(401, "UNAUTHORIZED")


def additional_catalog_router(transport: httpx.AsyncBaseTransport | None) -> APIRouter:
    router = APIRouter()

    @router.get("/v1/internal/catalog/openrouter", response_model=OpenRouterCatalog)
    async def discover_openrouter(authorization: str | None = Header(default=None)):
        if os.getenv("PYTHON_OPENROUTER_DISCOVERY_ENABLED") != "true":
            raise HTTPException(404, "NOT_FOUND")
        require_catalog_operator(authorization)
        try:
            return await discover_openrouter_catalog(transport)
        except OpenRouterCatalogError as error:
            raise HTTPException(429 if error.code == "PROVIDER_RATE_LIMITED" else 503, error.code) from None

    @router.get("/v1/internal/catalog/gemini", response_model=GeminiCatalog)
    async def discover_gemini(authorization: str | None = Header(default=None)):
        if os.getenv("PYTHON_GEMINI_DISCOVERY_ENABLED") != "true" or os.getenv("AI_DIRECT_DISCOVERY_ENABLED") != "true":
            raise HTTPException(404, "NOT_FOUND")
        require_catalog_operator(authorization)
        try:
            return await discover_gemini_catalog(os.getenv("GOOGLE_GENERATIVE_AI_API_KEY", ""), transport)
        except GeminiCatalogError as error:
            raise HTTPException(429 if error.code == "PROVIDER_RATE_LIMITED" else 503, error.code) from None

    return router

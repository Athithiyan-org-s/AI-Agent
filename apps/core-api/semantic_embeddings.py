"""Version-bound client for a private, locally provisioned embedding model."""
import math
import os
import re

import httpx
from pydantic import BaseModel, ConfigDict, Field

DIMENSIONS = 256
ORIGIN = "http://127.0.0.1:8030"


def semantic_enabled() -> bool:
    return (os.getenv("PYTHON_SEMANTIC_KNOWLEDGE_ENABLED") == "true"
            and os.getenv("PYTHON_OFFLINE_EXECUTION_ENABLED") != "true")


def embedding_version() -> str:
    revision = os.getenv("AI_EMBEDDING_MODEL_REVISION", "")
    if not re.fullmatch(r"[0-9a-f]{40}", revision):
        raise ValueError("Semantic model revision is not configured")
    return "embeddinggemma-300m-256:" + revision


class EmbeddingBatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version: str = Field(max_length=80)
    vectors: list[list[float]] = Field(min_length=1, max_length=64)


def validate_vectors(vectors, count: int):
    if len(vectors) != count:
        raise ValueError("Embedding count mismatch")
    for vector in vectors:
        if len(vector) != DIMENSIONS or any(not math.isfinite(x) for x in vector):
            raise ValueError("Invalid embedding vector")
        if not 0.99 <= math.sqrt(sum(x*x for x in vector)) <= 1.01:
            raise ValueError("Embedding is not normalized")
    return vectors


async def embed(texts: list[str], *, query: bool):
    if not semantic_enabled() or not 1 <= len(texts) <= 64:
        raise ValueError("Semantic embedding unavailable")
    if any(not isinstance(t, str) or not 1 <= len(t) <= 1024 for t in texts):
        raise ValueError("Invalid embedding input")
    version = embedding_version()
    async with httpx.AsyncClient(base_url=ORIGIN, trust_env=False,
                                follow_redirects=False, timeout=httpx.Timeout(60, connect=2)) as client:
        async with client.stream("POST", "/embed", json={
            "version": version, "kind": "query" if query else "document", "texts": texts
        }) as response:
            if response.status_code != 200:
                raise ValueError("Semantic embedding service unavailable")
            body = bytearray()
            async for chunk in response.aiter_bytes():
                if len(body) + len(chunk) > 512 * 1024:
                    raise ValueError("Embedding response exceeds bound")
                body.extend(chunk)
    batch = EmbeddingBatch.model_validate_json(bytes(body))
    if batch.version != version:
        raise ValueError("Embedding revision mismatch")
    return validate_vectors(batch.vectors, len(texts))

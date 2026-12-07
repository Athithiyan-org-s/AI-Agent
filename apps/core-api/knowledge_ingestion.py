"""Bounded UTF-8 ingestion and reproducible local embeddings for offline verification."""

from dataclasses import dataclass
from hashlib import blake2b, sha256
from math import sqrt
import re
from uuid import UUID


MAX_UPLOAD_BYTES = 256 * 1024
CHUNK_CHARACTERS = 1024
EMBEDDING_DIMENSIONS = 256
OFFLINE_EMBEDDING_VERSION = "offline-hashed-terms-v1"


@dataclass(frozen=True)
class DocumentChunk:
    document_id: UUID
    revision_sha256: str
    ordinal: int
    start_character: int
    end_character: int
    text: str


def extract_chunks(document_id: UUID, media_type: str, payload: bytes) -> list[DocumentChunk]:
    """Offsets index the original decoded text, including original line endings."""
    if media_type not in {"text/plain", "text/markdown"}:
        raise ValueError("unsupported_document_type")
    if len(payload) > MAX_UPLOAD_BYTES:
        raise ValueError("document_too_large")
    try:
        text = payload.decode("utf-8")
    except UnicodeDecodeError:
        raise ValueError("invalid_document_encoding") from None
    if not text.strip():
        raise ValueError("document_empty")
    if re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]", text):
        raise ValueError("document_contains_control_characters")

    revision = sha256(payload).hexdigest()
    chunks = []
    start = 0
    while start < len(text):
        end = min(start + CHUNK_CHARACTERS, len(text))
        if end < len(text):
            # Keep a paragraph or word intact when a nearby boundary exists.
            middle = start + CHUNK_CHARACTERS // 2
            boundary = text.rfind("\n", middle, end)
            if boundary == -1:
                boundary = text.rfind(" ", middle, end)
            if boundary >= middle:
                end = boundary + 1
        chunks.append(DocumentChunk(document_id, revision, len(chunks), start, end, text[start:end]))
        start = end
    return chunks


def offline_embedding(text: str) -> tuple[float, ...]:
    """Signed feature hashing for synthetic verification, with no network transport."""
    if len(text) > CHUNK_CHARACTERS:
        raise ValueError("embedding_input_too_large")
    scores = [0] * EMBEDDING_DIMENSIONS
    for word in re.findall(r"\w+", text.casefold()):
        digest = blake2b(word.encode("utf-8"), digest_size=2).digest()
        scores[digest[0]] += 1 if digest[1] & 1 else -1
    norm = sqrt(sum(score * score for score in scores))
    if not norm:
        return (0.0,) * EMBEDDING_DIMENSIONS
    return tuple(score / norm for score in scores)

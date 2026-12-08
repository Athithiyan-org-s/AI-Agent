"""Fenced deterministic embeddings on the shared worker. No external effects."""
import json
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from durable_worker import JobCommitted, JobFailure, WorkerUnavailable
from knowledge_ingestion import offline_embedding
from semantic_embeddings import embed, embedding_version, semantic_enabled


class StoredChunk(BaseModel):
    model_config=ConfigDict(extra="forbid")
    ordinal: int=Field(ge=0,le=63)
    content: str=Field(min_length=1,max_length=1024,repr=False)


class IngestContext(BaseModel):
    model_config=ConfigDict(extra="forbid")
    document_id: UUID
    revision: str=Field(pattern=r"^[0-9a-f]{64}$")
    chunks: list[StoredChunk]=Field(min_length=1,max_length=64,repr=False)


def make_knowledge_handler(rpc,store,worker_id,*,semantic=False):
    async def ingest(job):
        binding=store.binding(job,worker_id)
        context=IngestContext.model_validate_json(await rpc("read_knowledge_ingest",binding))
        if context.document_id!=job.resource_id or [c.ordinal for c in context.chunks]!=list(range(len(context.chunks))):
            raise JobFailure("INVALID_INGEST_CONTEXT")
        if semantic:
            if not semantic_enabled():
                raise JobFailure("SEMANTIC_EMBEDDING_DISABLED")
            try:
                vectors=await embed([c.content for c in context.chunks],query=False)
                version=embedding_version()
            except Exception:
                raise JobFailure("SEMANTIC_EMBEDDING_UNAVAILABLE",retryable=True) from None
            name="finish_semantic_knowledge_ingest"
            extra={"p_version":version}
        else:
            vectors=[offline_embedding(c.content) for c in context.chunks]
            name="finish_knowledge_ingest"
            extra={}
        code=json.loads(await rpc(name,{**binding,"p_revision":context.revision,"p_vectors":vectors,**extra}))
        if code!="SUCCEEDED":
            raise WorkerUnavailable("Knowledge commit outcome unknown")
        # SQL committed vectors and terminal job state atomically.
        raise JobCommitted()
    return ingest

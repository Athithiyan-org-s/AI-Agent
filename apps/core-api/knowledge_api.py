"""Caller-authenticated document and memory commands, no provider transport."""
import asyncio
from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

from knowledge_ingestion import extract_chunks, offline_embedding, OFFLINE_EMBEDDING_VERSION
from offline_api import Bearer, rpc
from offline_contracts import offline_enabled
from semantic_embeddings import semantic_enabled, embedding_version, embed


class KnowledgeCommand(BaseModel):
    model_config = ConfigDict(extra="forbid")
    workspace_id: UUID


class KnowledgeList(KnowledgeCommand):
    operation: Literal["documents", "ingests", "memories"]


class KnowledgeIngest(KnowledgeCommand):
    operation: Literal["ingest"]
    id: UUID
    title: str = Field(min_length=1, max_length=160)
    visibility: Literal["private", "workspace"]
    media_type: Literal["text/plain", "text/markdown"]
    content: str = Field(min_length=1, max_length=32768, repr=False)


class KnowledgeReindex(KnowledgeCommand):
    operation: Literal["reindex"]
    id: UUID
    document_id: UUID


class KnowledgeSearch(KnowledgeCommand):
    operation: Literal["search"]
    query: str = Field(min_length=1, max_length=256)
    method: Literal["text", "vector"] = "text"


class KnowledgeRemember(KnowledgeCommand):
    operation: Literal["remember"]
    content: str = Field(min_length=1, max_length=1024, repr=False)
    visibility: Literal["private", "workspace"]
    retention_days: int = Field(ge=1, le=90)


class KnowledgeForget(KnowledgeCommand):
    operation: Literal["forget_document", "forget_memory"]
    id: UUID


Command = Annotated[KnowledgeList | KnowledgeIngest | KnowledgeReindex | KnowledgeSearch | KnowledgeRemember | KnowledgeForget,
                    Field(discriminator="operation")]


class KnowledgeRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Document(KnowledgeRecord):
    id: UUID
    title: str = Field(max_length=160)
    visibility: Literal["private", "workspace"]
    revision: str = Field(pattern=r"^[0-9a-f]{64}$")
    created_at: datetime
    expires_at: datetime


class IngestStatus(KnowledgeRecord):
    id: UUID
    document_id: UUID
    state: Literal["queued","running","succeeded","failed","cancelled","reconciliation_required"]


class Citation(KnowledgeRecord):
    document_id: UUID
    revision: str = Field(pattern=r"^[0-9a-f]{64}$")
    ordinal: int = Field(ge=0,le=511)
    start_character: int = Field(ge=0,le=262143)
    content: str = Field(max_length=1024,repr=False)
    distance: float | None = Field(default=None,ge=0,le=1)


class Memory(KnowledgeRecord):
    id: UUID
    author_id: UUID
    content: str = Field(max_length=1024,repr=False)
    visibility: Literal["private", "workspace"]
    created_at: datetime
    expires_at: datetime


class KnowledgeResponse(KnowledgeRecord):
    operation: Literal["documents","ingests","memories","ingest","reindex","search","remember","forget_document","forget_memory"]
    data: list[Document] | list[IngestStatus] | list[Citation] | list[Memory] | IngestStatus | UUID | bool


def install_knowledge_routes(app,credentials,authenticated_user,client):
    @app.post("/v1/knowledge",response_model=KnowledgeResponse)
    async def knowledge_command(body: Command,authorization: Bearer):
        if not (offline_enabled() or semantic_enabled()):
            raise HTTPException(404,"NOT_FOUND")
        origin,headers=credentials(authorization)
        params={"p_workspace":str(body.workspace_id)}
        op=body.operation
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                await authenticated_user(upstream,headers)
                if isinstance(body,KnowledgeList):
                    name,shape={
                        "documents":("list_knowledge_documents",list[Document]),
                        "ingests":("list_knowledge_ingests",list[IngestStatus]),
                        "memories":("list_knowledge_memories",list[Memory])
                    }[op]
                elif isinstance(body,KnowledgeIngest):
                    raw=body.content.encode("utf-8")
                    if len(raw)>32768:
                        raise HTTPException(400,"Document exceeds 32 KiB acceptance bound")
                    try:
                        chunks=extract_chunks(body.id,body.media_type,raw)
                    except ValueError:
                        raise HTTPException(400,"Invalid document") from None
                    name,shape="queue_knowledge_ingest",IngestStatus
                    params.update(p_id=str(body.id),p_title=body.title,p_visibility=body.visibility,
                                  p_media_type=body.media_type,p_chunks=[c.text for c in chunks])
                elif isinstance(body,KnowledgeReindex):
                    if not semantic_enabled():
                        raise HTTPException(404,"NOT_FOUND")
                    name,shape="queue_knowledge_reindex",IngestStatus
                    params.update(p_id=str(body.id),p_document=str(body.document_id))
                elif isinstance(body,KnowledgeSearch):
                    if body.method=="text":
                        name,shape="search_knowledge_documents",list[Citation]
                        params.update(p_query=body.query,p_limit=20)
                    else:
                        if semantic_enabled():
                            vector=(await embed([body.query],query=True))[0]
                            version=embedding_version()
                        else:
                            vector=offline_embedding(body.query)
                            version=OFFLINE_EMBEDDING_VERSION
                        if not any(vector):
                            raise HTTPException(400,"Search requires a nonzero query embedding")
                        name,shape="match_knowledge_chunks",list[Citation]
                        params.update(p_embedding=vector,p_version=version,p_limit=20)
                elif isinstance(body,KnowledgeRemember):
                    name,shape="remember_preference",UUID
                    params.update(p_content=body.content,p_visibility=body.visibility,p_retention_days=body.retention_days)
                else:
                    name,shape=("forget_knowledge_document",bool) if op=="forget_document" else ("forget_preference",bool)
                    params["p_document" if op=="forget_document" else "p_memory"]=str(body.id)
                data=await rpc(upstream,headers,name,params,shape)
                if isinstance(data,list) and len(data)>(20 if op=="search" else 100):
                    raise HTTPException(502,"Invalid bounded result")
                if isinstance(body,(KnowledgeIngest,KnowledgeReindex)) and data.id!=body.id:
                    raise HTTPException(502,"Invalid job binding")
                if isinstance(body,KnowledgeReindex) and data.document_id!=body.document_id:
                    raise HTTPException(502,"Invalid document binding")
                return KnowledgeResponse(operation=op,data=data)
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Knowledge service unavailable") from None

"""Explicitly consented, exact-content knowledge sharing approval."""
import asyncio
import os
from datetime import datetime
from typing import Annotated,Literal
from uuid import UUID

import httpx
from fastapi import HTTPException
from pydantic import BaseModel,ConfigDict,Field
from offline_api import Bearer,rpc


class Strict(BaseModel):
    model_config=ConfigDict(extra="forbid")


class ListApprovals(Strict):
    operation: Literal["list"]
    workspace_id: UUID


class RequestApproval(Strict):
    operation: Literal["request"]
    workspace_id: UUID
    id: UUID
    document_id: UUID


class ChangeApproval(Strict):
    operation: Literal["approve","reject","revoke","execute"]
    workspace_id: UUID
    id: UUID
    content_digest: str=Field(pattern=r"^[0-9a-f]{64}$")


Command=Annotated[ListApprovals|RequestApproval|ChangeApproval,Field(discriminator="operation")]


class Approval(Strict):
    id: UUID
    workspace_id: UUID
    requester_id: UUID
    document_id: UUID
    title: str=Field(max_length=160)
    action: Literal["share_document"]
    revision: str=Field(pattern=r"^[0-9a-f]{64}$")
    content_digest: str=Field(pattern=r"^[0-9a-f]{64}$")
    state: Literal["pending","approved","rejected","revoked","executed","expired"]
    reviewer_id: UUID|None
    created_at: datetime
    expires_at: datetime
    decided_at: datetime|None
    executed_at: datetime|None


def install_approval_routes(app,credentials,authenticated_user,client):
    @app.post("/v1/approvals",response_model=Approval|list[Approval])
    async def approvals(body:Command,authorization:Bearer):
        if os.getenv("THINKFRAME_APPROVALS_ENABLED")!="true":
            raise HTTPException(404,"NOT_FOUND")
        origin,headers=credentials(authorization)
        params={"p_workspace":str(body.workspace_id)}
        try:
            async with asyncio.timeout(10),client(origin) as upstream:
                actor=await authenticated_user(upstream,headers)
                if isinstance(body,ListApprovals):
                    rows=await rpc(upstream,headers,"list_knowledge_shares",params,list[Approval])
                    if len(rows)>50 or len({a.id for a in rows})!=len(rows) or any(a.workspace_id!=body.workspace_id for a in rows):
                        raise HTTPException(502,"Invalid approval scope")
                    return rows
                params["p_id"]=str(body.id)
                if isinstance(body,RequestApproval):
                    result=await rpc(upstream,headers,"request_knowledge_share",{**params,"p_document":str(body.document_id)},Approval)
                    if result.requester_id!=actor or result.document_id!=body.document_id:
                        raise HTTPException(502,"Invalid approval binding")
                else:
                    result=await rpc(upstream,headers,"change_knowledge_share",{**params,
                        "p_digest":body.content_digest,"p_action":body.operation},Approval)
                    if result.content_digest!=body.content_digest:
                        raise HTTPException(502,"Invalid approval digest")
                    if body.operation in ("approve","reject") and (result.reviewer_id!=actor or result.requester_id==actor):
                        raise HTTPException(502,"Invalid reviewer binding")
                    if body.operation in ("revoke","execute") and result.requester_id!=actor:
                        raise HTTPException(502,"Invalid requester binding")
                if result.id!=body.id or result.workspace_id!=body.workspace_id:
                    raise HTTPException(502,"Invalid approval identity")
                return result
        except (TimeoutError,httpx.HTTPError,ValueError,TypeError,KeyError):
            raise HTTPException(503,"Approval service unavailable") from None

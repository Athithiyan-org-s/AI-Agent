"""Caller-bound knowledge visibility shared by local and hosted preview paths."""
from datetime import UTC, datetime

from fastapi import HTTPException
from knowledge_api import Document, Memory
from offline_api import rpc


async def authorize_workspace(upstream, headers, workspace_id, user_id):
    response = await upstream.get("/rest/v1/workspace_members", headers=headers, params={
        "select": "workspace_id,user_id,role,status",
        "workspace_id": f"eq.{workspace_id}", "user_id": f"eq.{user_id}",
        "status": "eq.active", "limit": "2",
    })
    if response.status_code != 200:
        raise HTTPException(403, "Forbidden")
    rows = response.json()
    if (not isinstance(rows, list) or len(rows) != 1
            or not isinstance(rows[0], dict)
            or rows[0].get("workspace_id") != str(workspace_id)
            or rows[0].get("user_id") != str(user_id)
            or rows[0].get("status") != "active"
            or rows[0].get("role") not in {"owner", "admin", "manager", "member"}):
        raise HTTPException(403, "Forbidden")


def live_rows(rows, *, maximum=100):
    now = datetime.now(UTC)
    if len(rows) > maximum or len({row.id for row in rows}) != len(rows):
        raise ValueError("Invalid knowledge result")
    if any(row.expires_at.utcoffset() is None for row in rows):
        raise ValueError("Invalid knowledge expiry")
    return {row.id: row for row in rows if row.expires_at > now}


async def visible_context(upstream, headers, workspace, *, documents, memories):
    params = {"p_workspace": str(workspace)}
    docs = live_rows(await rpc(upstream, headers, "list_knowledge_documents", params, list[Document])) if documents else {}
    mems = live_rows(await rpc(upstream, headers, "list_knowledge_memories", params, list[Memory])) if memories else {}
    return docs, mems


async def confirm_context(upstream, headers, workspace, references, memories, *, private_only=False):
    # Fail closed if a document was removed/reindexed or a memory changed
    # while the local model was running. Do not rerun the model.
    docs, mems = await visible_context(upstream, headers, workspace,
                                      documents=bool(references), memories=bool(memories))
    if any(ref.document_id not in docs or docs[ref.document_id].revision != ref.revision
           or (private_only and docs[ref.document_id].visibility != "private") for ref in references):
        raise HTTPException(403, "Knowledge access changed")
    if any(mems.get(memory.id) != memory for memory in memories):
        raise HTTPException(403, "Memory access changed")



"""Caller-scoped accounting; a reservation or claim never implies inference."""

from collections import Counter
from datetime import timedelta
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field

from workspaces import activity_time, require_workspace_admin, workspace_uuid

MAX_BODY = 256 * 1024
Count = Annotated[int, Field(ge=0, le=10000)]
TokenText = Annotated[str, Field(pattern=r"^(0|[1-9][0-9]{0,19})$")]
State = Literal["legacy_reserved", "reserved", "claimed", "cancelled", "expired", "ambiguous", "settled"]


class UsageCounts(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    total: Count
    legacy_reserved: Count
    reserved: Count
    claimed: Count
    cancelled: Count
    expired: Count
    ambiguous: Count
    settled: Count


class SettledUsage(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    input_tokens: TokenText
    output_tokens: TokenText
    total_tokens: TokenText
    cost_status: Literal["zero_reported", "zero_verified", "zero_mixed"]


class UsageHistoryRecord(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    request_id: UUID
    reserved_at: str
    lifecycle_updated_at: str | None
    execution_state: State
    input_tokens: TokenText | None
    output_tokens: TokenText | None
    total_tokens: TokenText | None
    cost_status: Literal["unknown", "zero_reported", "zero_verified"]


class UsageCursor(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    reserved_at: str
    id: UUID


class UsageSummary(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    workspace_id: UUID
    organization_id: UUID | None
    from_reserved_at: str
    to_reserved_at: str
    counts: UsageCounts
    settled_usage: SettledUsage | None
    quota_limit: None
    history: list[UsageHistoryRecord] = Field(max_length=100)
    next_cursor: UsageCursor | None


def validate_tokens(input_tokens: str, output_tokens: str, total_tokens: str):
    if int(total_tokens) < max(int(input_tokens), int(output_tokens)):
        raise ValueError("Inconsistent usage totals")


def validate_summary(summary: UsageSummary, workspace_id: UUID, organization_id: UUID | None,
                     start, end, limit: int, cursor):
    if (summary.workspace_id != workspace_id or summary.organization_id != organization_id
            or activity_time(summary.from_reserved_at) != start or activity_time(summary.to_reserved_at) != end):
        raise ValueError("Invalid usage scope")
    counts = summary.counts.model_dump()
    if sum(v for k, v in counts.items() if k != "total") != summary.counts.total:
        raise ValueError("Invalid usage counts")
    if (summary.counts.settled == 0) != (summary.settled_usage is None):
        raise ValueError("Invalid settled usage state")
    if summary.settled_usage is not None:
        settled = summary.settled_usage
        validate_tokens(settled.input_tokens, settled.output_tokens, settled.total_tokens)
    if len(summary.history) > min(limit, summary.counts.total):
        raise ValueError("Invalid usage page size")
    previous = cursor
    seen = set()
    states = Counter()
    page_totals = [0, 0, 0]
    for record in summary.history:
        timestamp = activity_time(record.reserved_at)
        key = (timestamp, record.request_id)
        if (not start <= timestamp < end or record.request_id in seen
                or (previous is not None and key >= previous)):
            raise ValueError("Invalid usage history ordering")
        if record.lifecycle_updated_at is not None:
            if activity_time(record.lifecycle_updated_at) < timestamp:
                raise ValueError("Invalid lifecycle timestamp")
        elif record.execution_state != "legacy_reserved":
            raise ValueError("Missing lifecycle timestamp")
        values = (record.input_tokens, record.output_tokens, record.total_tokens)
        if record.execution_state == "settled":
            if any(v is None for v in values) or record.cost_status not in {"zero_reported", "zero_verified"}:
                raise ValueError("Invalid settled record")
            validate_tokens(*values)
            if any(int(v) > 2**53 - 1 for v in values):
                raise ValueError("Invalid record token bound")
            for i, value in enumerate(values):
                page_totals[i] += int(value)
        elif any(v is not None for v in values) or record.cost_status != "unknown":
            raise ValueError("Unsettled record contains claimed usage")
        seen.add(record.request_id)
        states[record.execution_state] += 1
        previous = key
    if any(value > counts[state] for state, value in states.items()):
        raise ValueError("Usage history exceeds counts")
    if summary.settled_usage is not None:
        limits = (summary.settled_usage.input_tokens, summary.settled_usage.output_tokens,
                  summary.settled_usage.total_tokens)
        if any(value > int(bound) for value, bound in zip(page_totals, limits)):
            raise ValueError("History exceeds settled usage")
    if cursor is None and len(summary.history) != min(limit, summary.counts.total):
        raise ValueError("Incomplete initial usage page")
    if summary.next_cursor is not None:
        if (len(summary.history) != limit or previous is None
                or (activity_time(summary.next_cursor.reserved_at), summary.next_cursor.id) != previous
                or summary.counts.total <= len(summary.history)):
            raise ValueError("Invalid usage cursor")
    elif cursor is None and summary.counts.total > len(summary.history):
        raise ValueError("Missing usage cursor")


async def read_workspace_usage(upstream: httpx.AsyncClient, headers: dict[str, str],
                               user_id: UUID, workspace_id: UUID, organization_id: UUID | None,
                               from_reserved_at: str, to_reserved_at: str, limit: int,
                               before_reserved_at: str | None = None, before_id: str | None = None) -> UsageSummary:
    if not 1 <= limit <= 100 or (before_reserved_at is None) != (before_id is None):
        raise HTTPException(400, "Invalid usage filters")
    cursor = None
    try:
        start = activity_time(from_reserved_at)
        end = activity_time(to_reserved_at)
        if not timedelta(0) < end - start <= timedelta(days=31):
            raise ValueError("Invalid range")
        if before_reserved_at is not None and before_id is not None:
            stamp = activity_time(before_reserved_at)
            if not start <= stamp < end:
                raise ValueError("Invalid cursor range")
            cursor = (stamp, workspace_uuid(before_id, 400, "Invalid usage filters"))
    except ValueError:
        raise HTTPException(400, "Invalid usage filters") from None

    await require_workspace_admin(upstream, headers, workspace_id, user_id)
    params = {
        "p_workspace_id": str(workspace_id),
        "p_organization_id": str(organization_id) if organization_id else None,
        "p_from": start.isoformat(),
        "p_to": end.isoformat(),
        "p_limit": limit,
        "p_before_reserved_at": cursor[0].isoformat() if cursor else None,
        "p_before_id": str(cursor[1]) if cursor else None,
    }
    async with upstream.stream("POST", "/rest/v1/rpc/read_ai_workspace_usage", headers=headers, json=params) as response:
        if response.status_code in (401, 403):
            raise HTTPException(response.status_code, "Forbidden" if response.status_code == 403 else "Unauthorized")
        if response.status_code == 400:
            raise HTTPException(400, "Invalid usage filters or range")
        response.raise_for_status()
        body = bytearray()
        async for chunk in response.aiter_bytes():
            if len(body) + len(chunk) > MAX_BODY:
                raise ValueError("Usage response too large")
            body.extend(chunk)
    summary = UsageSummary.model_validate_json(bytes(body))
    validate_summary(summary, workspace_id, organization_id, start, end, limit, cursor)
    await require_workspace_admin(upstream, headers, workspace_id, user_id)
    return summary

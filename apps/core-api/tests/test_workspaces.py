import asyncio
from uuid import UUID

import httpx
import pytest

from workspaces import read_workspaces

USER = UUID("11111111-1111-4111-8111-111111111111")
OTHER = "22222222-2222-4222-8222-222222222222"
WORKSPACE = "33333333-3333-4333-8333-333333333333"
ROW = {"user_id": str(USER), "workspace_id": WORKSPACE, "role": "owner", "status": "active", "workspaces": {"id": WORKSPACE, "name": "Personal", "kind": "personal", "organization_id": None, "created_at": "2026-01-01T00:00:00Z"}}
HEADERS = {"apikey": "sb_publishable_test", "Authorization": "Bearer user-token"}


def fetch(rows, content_range, status=200):
    def handler(request):
        assert request.url.path == "/rest/v1/workspace_members"
        assert request.url.params["user_id"] == f"eq.{USER}"
        assert request.url.params["status"] == "eq.active"
        assert request.headers["authorization"] == "Bearer user-token"
        assert request.headers["apikey"] == "sb_publishable_test"
        assert request.headers["prefer"] == "count=exact"
        return httpx.Response(status, json=rows, headers={"Content-Range": content_range})

    async def run():
        async with httpx.AsyncClient(base_url="https://example.test", transport=httpx.MockTransport(handler)) as client:
            return await read_workspaces(client, HEADERS, USER)

    return asyncio.run(run()).model_dump(mode="json")


@pytest.mark.parametrize("rows,content_range", [([ROW], "0-0/1"), ([], "*/0"), ([dict(ROW, workspaces=None)], "0-0/1")])
def test_contract(rows, content_range):
    assert fetch(rows, content_range) == {"workspaces": [{key: value for key, value in row.items() if key != "user_id"} for row in rows]}


@pytest.mark.parametrize("rows,content_range", [([dict(ROW, user_id=OTHER)], "0-0/1"), ([dict(ROW, status="suspended")], "0-0/1"), ([dict(ROW, workspaces=dict(ROW["workspaces"], id=OTHER))], "0-0/1"), ([ROW, ROW], "0-1/2"), ([ROW], "0-0/2"), ([ROW], "0-0/*"), ([ROW], ""), ([dict(ROW, role="invalid")], "0-0/1"), ({"unexpected": ROW}, "0-0/1")])
def test_rejects_unscoped_incomplete_or_invalid_results(rows, content_range):
    with pytest.raises(ValueError):
        fetch(rows, content_range)


def test_upstream_error():
    with pytest.raises(httpx.HTTPStatusError):
        fetch([], "*/0", status=503)

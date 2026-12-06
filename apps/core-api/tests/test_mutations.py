import json

import httpx
import pytest
from fastapi.testclient import TestClient

from main import create_app

USER = "11111111-1111-4111-8111-111111111111"
OTHER = "22222222-2222-4222-8222-222222222222"
WORKSPACE = "33333333-3333-4333-8333-333333333333"
TOKEN = {"Authorization": "Bearer synthetic-token"}
PROFILE = {"user_id": USER, "display_name": "New", "avatar_path": None, "preferences": {}, "created_at": "2026-01-01", "updated_at": "2026-01-02"}


@pytest.fixture(autouse=True)
def config(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.test")
    monkeypatch.setenv("SUPABASE_PUBLIC_KEY", "sb_publishable_test")
    monkeypatch.setenv("PYTHON_CORE_WRITES_ENABLED", "true")


def api(handler):
    def upstream(request):
        assert request.headers["authorization"] == "Bearer synthetic-token"
        assert request.headers["apikey"] == "sb_publishable_test"
        if request.url.path == "/auth/v1/user":
            return httpx.Response(200, json={"id": USER})
        return handler(request)
    return TestClient(create_app(httpx.MockTransport(upstream)))


@pytest.mark.parametrize("method,path", [("PATCH", "/v1/profile"), ("POST", "/v1/workspaces")])
def test_disabled_and_missing_auth(monkeypatch, method, path):
    client = api(lambda _: pytest.fail("unexpected mutation"))
    assert client.request(method, path, json={}).status_code == 401
    monkeypatch.setenv("PYTHON_CORE_WRITES_ENABLED", "false")
    assert client.request(method, path, headers=TOKEN, json={}).status_code == 503


@pytest.mark.parametrize("body", [{}, {"display_name": ""}, {"display_name": "x" * 121}, {"display_name": 2}, {"preferences": []}, {"preferences": None}, {"user_id": OTHER}])
def test_profile_validation(body):
    client = api(lambda _: pytest.fail("invalid update reached database"))
    assert client.patch("/v1/profile", headers=TOKEN, json=body).status_code == 400


def test_profile_allowlist_and_scope():
    def handler(request):
        assert request.method == "PATCH"
        assert request.url.path == "/rest/v1/profiles"
        assert request.url.params["user_id"] == f"eq.{USER}"
        assert request.headers["prefer"] == "return=representation"
        assert json.loads(request.content) == {"display_name": "New", "preferences": {}}
        return httpx.Response(200, json=[PROFILE])
    response = api(handler).patch("/v1/profile", headers=TOKEN, json={"display_name": " New ", "preferences": {}, "user_id": OTHER, "avatar_path": "forged"})
    assert response.status_code == 200
    assert response.json() == {"profile": PROFILE}


@pytest.mark.parametrize("rows,status", [([], 400), ([PROFILE, PROFILE], 400), ([dict(PROFILE, user_id=OTHER)], 502), ([{}], 502)])
def test_profile_rejects_wrong_result(rows, status):
    response = api(lambda _: httpx.Response(200, json=rows)).patch("/v1/profile", headers=TOKEN, json={"display_name": "New"})
    assert response.status_code == status
    assert OTHER not in response.text


@pytest.mark.parametrize("content,status", [(b"not-json", 400), (b'{"preferences":{"x":NaN}}', 400), (b'{"preferences":{"x":1e999}}', 400), (b"x" * 65537, 413)])
def test_invalid_body(content, status):
    response = api(lambda _: pytest.fail("invalid body reached database")).patch("/v1/profile", headers=TOKEN, content=content)
    assert response.status_code == status


def test_create_organization_uses_existing_rpc():
    def handler(request):
        assert request.method == "POST"
        assert request.url.path == "/rest/v1/rpc/create_organization_workspace"
        assert json.loads(request.content) == {"p_organization_name": "Org", "p_slug": "new-org", "p_workspace_name": "Workspace"}
        return httpx.Response(200, json=WORKSPACE)
    response = api(handler).post("/v1/workspaces", headers=TOKEN, json={"name": "Org", "slug": "NEW-ORG", "workspaceName": "Workspace", "user_id": OTHER})
    assert response.status_code == 201
    assert response.json() == {"workspaceId": WORKSPACE}


@pytest.mark.parametrize("code,status,message", [("23505", 409, "Slug already exists."), ("42501", 403, "Organization creation failed."), ("22023", 400, "Organization creation failed."), ("unknown", 500, "Organization creation failed.")])
def test_create_organization_redacts_database_errors(code, status, message):
    client = api(lambda _: httpx.Response(status, json={"code": code, "message": "private database details"}))
    response = client.post("/v1/workspaces", headers=TOKEN, json={"name": "Org", "slug": "org", "workspaceName": "Workspace"})
    assert response.status_code == (503 if status >= 500 else 400)
    assert response.json() == {"detail": message}


def test_invalid_token_does_not_write():
    client = TestClient(create_app(httpx.MockTransport(lambda request: httpx.Response(401) if request.url.path == "/auth/v1/user" else pytest.fail("unauthorized write"))))
    assert client.patch("/v1/profile", headers=TOKEN, json={"display_name": "New"}).status_code == 401
    assert client.post("/v1/workspaces", headers=TOKEN, json={}).status_code == 401

import json

from export_openapi import OUTPUT
from main import create_app


def test_checked_in_contract_matches_app():
    assert json.loads(OUTPUT.read_text()) == create_app().openapi()


def test_profile_read_matches_web_bridge_fixture(monkeypatch):
    import httpx
    from fastapi.testclient import TestClient

    monkeypatch.setenv("SUPABASE_URL", "https://example.test")
    monkeypatch.setenv("SUPABASE_PUBLIC_KEY", "sb_publishable_fixture")
    fixture = OUTPUT.parents[2] / "packages/contracts/fixtures/profile-read.json"
    expected = json.loads(fixture.read_text())
    profile = expected["profile"]

    def upstream(request):
        if request.url.path == "/auth/v1/user":
            return httpx.Response(200, json={"id": profile["user_id"]})
        assert request.url.path == "/rest/v1/profiles"
        return httpx.Response(200, json=[profile])

    with TestClient(create_app(httpx.MockTransport(upstream))) as client:
        response = client.get("/v1/profile", headers={"Authorization": "Bearer fixture"})
    assert response.status_code == 200
    assert response.json() == expected

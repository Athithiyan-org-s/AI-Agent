"""Integration check against disposable CI Supabase only; never hosted data."""

import os
import secrets
from urllib.parse import urlsplit
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient

from main import create_app


def require(condition: bool, message: str):
    if not condition:
        raise RuntimeError(message)


def main():
    origin = os.environ["SUPABASE_URL"]
    public_key = os.environ["SUPABASE_PUBLIC_KEY"]
    service_key = os.environ["CORE_TEST_SERVICE_KEY"]
    url = urlsplit(origin)
    require(
        os.getenv("RUNNER_ENVIRONMENT") == "github-hosted"
        and url.scheme == "http" and url.hostname == "127.0.0.1"
        and not (url.username or url.password or url.path or url.query or url.fragment),
        "Refusing to create fixtures outside disposable loopback CI",
    )
    users = []
    with httpx.Client(base_url=origin, timeout=10, trust_env=False, follow_redirects=False) as supabase:
        for _ in range(2):
            email = f"python-core-{uuid4()}@example.test"
            password = secrets.token_urlsafe(32)
            created = supabase.post(
                "/auth/v1/admin/users",
                headers={"apikey": service_key, "Authorization": f"Bearer {service_key}"},
                json={"email": email, "password": password, "email_confirm": True},
            )
            require(created.is_success, "Synthetic user provisioning failed")
            user_id = created.json()["id"]
            signed_in = supabase.post(
                "/auth/v1/token",
                params={"grant_type": "password"},
                headers={"apikey": public_key},
                json={"email": email, "password": password},
            )
            require(signed_in.is_success, "Synthetic sign-in failed")
            users.append((user_id, signed_in.json()["access_token"]))
        with TestClient(create_app()) as core:
            require(core.get("/ready").status_code == 200, "Core readiness failed")
            require(core.get("/v1/workspaces").status_code == 401, "Missing token accepted")
            require(core.get("/v1/workspaces", headers={"Authorization": "Bearer invalid"}).status_code == 401, "Invalid token accepted")
            workspace_ids = []
            for user_id, token in users:
                headers = {"Authorization": f"Bearer {token}"}
                profile = core.get("/v1/profile", headers=headers)
                require(profile.status_code == 200, "Profile integration failed")
                require(profile.json()["profile"]["user_id"] == user_id, "Profile scope mismatch")
                other_id = next(uid for uid, _ in users if uid != user_id)
                listing = core.get("/v1/workspaces", headers=headers, params={"user_id": other_id})
                require(listing.status_code == 200, "Workspace integration failed")
                rows = listing.json()["workspaces"]
                require(len(rows) == 1 and rows[0]["role"] == "owner" and rows[0]["status"] == "active", "Expected one personal owner membership")
                require(rows[0]["workspaces"]["kind"] == "personal", "Wrong workspace kind")
                require(rows[0]["workspaces"]["id"] == rows[0]["workspace_id"], "Workspace relation mismatch")
                workspace_ids.append(rows[0]["workspace_id"])
                other = supabase.get(
                    "/rest/v1/workspace_members",
                    headers={"apikey": public_key, **headers},
                    params={"select": "workspace_id", "user_id": f"eq.{other_id}"},
                )
                require(other.is_success and other.json() == [], "Cross-user membership RLS failure")
            require(workspace_ids[0] != workspace_ids[1], "Cross-user workspace disclosure")
    print("Disposable Supabase Auth, profile, workspace and two-user RLS integration passed.")


if __name__ == "__main__":
    main()

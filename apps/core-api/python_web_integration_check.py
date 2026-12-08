"""Read-only browser-server contract against disposable Auth and the private core."""

import os
import time

import httpx

from web_auth import CSRF_COOKIE, SESSION_COOKIE

ORIGIN = "http://127.0.0.1:8010"


def main():
    assert os.getenv("RUNNER_ENVIRONMENT") == "github-hosted"
    assert os.getenv("SUPABASE_URL") in {"http://127.0.0.1:55433", "http://localhost:55433"}
    assert os.getenv("PYTHON_WEB_ORIGIN") == ORIGIN
    assert os.getenv("PYTHON_WEB_CORE_URL") == "http://127.0.0.1:8000"
    email, password = os.environ["E2E_TEST_EMAIL"], os.environ["E2E_TEST_PASSWORD"]
    assert email.endswith("@example.test")
    with httpx.Client(base_url=ORIGIN, timeout=15, follow_redirects=False, trust_env=False) as client:
        for attempt in range(30):
            try:
                if client.get("/health").status_code == 200:
                    break
            except httpx.HTTPError:
                pass
            time.sleep(0.5)
        else:
            raise AssertionError("Python web not ready")
        landing = client.get("/")
        assert landing.status_code == 200 and "ThinkFrame" in landing.text
        assert client.get("/brand/thinkframe.svg").status_code == 200
        assert client.get("/assets/python-web.css").status_code == 200
        assert client.get("/app").status_code == 303
        assert client.get("/login").status_code == 200
        response = client.post("/login", headers={"Origin": ORIGIN}, data={"csrf": client.cookies[CSRF_COOKIE], "email": email, "password": password})
        assert response.status_code == 303 and response.headers.get("location") == "/app"
        assert SESSION_COOKIE in client.cookies
        for route, heading in (("/app", "Dashboard"), ("/app/profile", "Profile"), ("/app/workspaces", "Workspaces")):
            response = client.get(route)
            assert response.status_code == 200 and f"<h1>{heading}</h1>" in response.text
        response = client.post("/auth/signout", headers={"Origin": ORIGIN}, data={"csrf": client.cookies[CSRF_COOKIE]})
        assert response.status_code == 303 and SESSION_COOKIE not in client.cookies
        assert client.get("/app").status_code == 303
        assert client.get("/v1/profile").status_code == 404
    print("Python web: disposable Auth, caller-bound core pages, logout and route isolation passed")


if __name__ == "__main__":
    main()

"""Independent Python web candidate. No private API mounting or legacy fallback."""

import hmac
import json
import os
from html import escape
from urllib.parse import parse_qs, urlencode, urlsplit
from uuid import UUID

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse, Response
from starlette.middleware.trustedhost import TrustedHostMiddleware

from public_web import HEADERS, app as landing_app
from web_auth import (CSRF_COOKIE, FLOW_COOKIE, FLOW_SECONDS, SESSION_COOKIE,
                      SESSION_SECONDS, Auth, clear_cookie, local_origin,
                      random_id, set_cookie, valid_id, web_origin)

LINKS = (("/app", "Dashboard"), ("/app/profile", "Profile"), ("/app/workspaces", "Workspaces"))
WEB_HEADERS = {**HEADERS, "Content-Security-Policy": HEADERS["Content-Security-Policy"].replace("form-action 'none'", "form-action 'self'")}


def continuation(value: str | None) -> str:
    return value if value in {path for path, _ in LINKS} else "/app"


def field(label: str, name: str, kind: str = "text", *, extra: str = "") -> str:
    return f'<label>{label}<input name="{name}" type="{kind}" required {extra}></label>'


def hidden(name: str, value: str) -> str:
    return f'<input type="hidden" name="{name}" value="{escape(value, quote=True)}">'


def form(action: str, csrf: str, fields: str, label: str) -> str:
    return f'<form class="web-form" method="post" action="{action}">{hidden("csrf", csrf)}{fields}<button class="button primary" type="submit">{label}</button></form>'


def csrf_value(request: Request) -> str:
    value = request.cookies.get(CSRF_COOKIE)
    return value if valid_id(value) else random_id()


def page(title: str, content: str, *, csrf: str | None = None, private=False, status=200) -> HTMLResponse:
    nav = ""
    if private:
        nav = '<nav aria-label="Application navigation">' + " ".join(f'<a class="button secondary" href="{path}">{label}</a>' for path, label in LINKS) + '</nav>'
        nav += form("/auth/signout", csrf or "", "", "Sign out")
    response = HTMLResponse(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} | ThinkFrame</title><link rel="icon" href="/brand/thinkframe.svg"><link rel="stylesheet" href="/assets/thinkframe-landing.css"><link rel="stylesheet" href="/assets/python-web.css"></head><body><div class="frame"><header><a class="brand" href="/" aria-label="ThinkFrame home"><img src="/brand/thinkframe.svg" width="36" height="36" alt="">ThinkFrame</a>{nav}</header><main class="web-main"><h1>{escape(title)}</h1>{content}</main><footer>Python local preview</footer></div></body></html>''', status_code=status, headers=WEB_HEADERS)
    if csrf:
        set_cookie(response, CSRF_COOKIE, csrf, SESSION_SECONDS)
    return response


async def fields(request: Request) -> dict[str, str]:
    if request.headers.get("origin") != web_origin():
        raise HTTPException(403, "Invalid request origin")
    if request.headers.get("content-type", "").split(";", 1)[0].lower() != "application/x-www-form-urlencoded":
        raise HTTPException(415, "Expected form data")
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > 16 * 1024:
            raise HTTPException(413, "Form too large")
    try:
        values = parse_qs(body.decode("utf-8"), keep_blank_values=True, strict_parsing=True, max_num_fields=16, errors="strict")
    except (ValueError, UnicodeError):
        raise HTTPException(400, "Invalid form") from None
    if any(len(v) != 1 for v in values.values()):
        raise HTTPException(400, "Invalid form")
    result = {key: value[0] for key, value in values.items()}
    cookie, submitted = request.cookies.get(CSRF_COOKIE), result.pop("csrf", "")
    if not valid_id(cookie) or not valid_id(submitted) or not hmac.compare_digest(cookie or "", submitted):
        raise HTTPException(403, "Invalid form token")
    return result


def email_address(values: dict) -> str:
    email = values.get("email", "").strip().lower()
    if not 3 <= len(email) <= 254 or email.count("@") != 1 or any(c.isspace() for c in email):
        raise HTTPException(400, "Enter a valid email address")
    return email


def password(values: dict, *, new=False) -> str:
    value = values.get("password", "")
    if not (12 if new else 1) <= len(value) <= 1024 or (new and value != values.get("confirm")):
        raise HTTPException(400, "Invalid password or confirmation")
    return value


def redirect(path: str, status=303) -> RedirectResponse:
    return RedirectResponse(path, status_code=status, headers=WEB_HEADERS)


def session_response(request: Request, auth: Auth, identifier: str, path: str) -> RedirectResponse:
    auth.sessions.pop(request.cookies.get(SESSION_COOKIE, ""), None)
    response = redirect(path)
    set_cookie(response, SESSION_COOKIE, identifier, SESSION_SECONDS)
    set_cookie(response, CSRF_COOKIE, random_id(), SESSION_SECONDS)
    clear_cookie(response, FLOW_COOKIE)
    return response


async def core(transport, session, method: str, path: str, body=None) -> dict:
    origin = local_origin(os.getenv("PYTHON_WEB_CORE_URL", "http://127.0.0.1:8000"))
    try:
        async with httpx.AsyncClient(base_url=origin, transport=transport, follow_redirects=False, timeout=12, trust_env=False) as client:
            async with client.stream(method, path, headers={"Authorization": "Bearer " + session.access}, json=body) as response:
                if response.status_code in (400, 401, 403, 404, 409, 429):
                    raise HTTPException(response.status_code, "Core request rejected")
                if not response.is_success:
                    raise HTTPException(503, "Core unavailable")
                data = bytearray()
                async for chunk in response.aiter_bytes():
                    data.extend(chunk)
                    if len(data) > 1024 * 1024:
                        raise HTTPException(502, "Core response too large")
        result = json.loads(data)
        if not isinstance(result, dict):
            raise ValueError("not an object")
        return result
    except (ValueError, UnicodeError, httpx.HTTPError):
        raise HTTPException(503, "Core unavailable") from None


def create_app(auth_transport=None, core_transport=None) -> FastAPI:
    app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    auth = Auth(auth_transport)
    app.state.auth = auth

    @app.middleware("http")
    async def security(request: Request, call_next):
        # Limit all routes, including the mounted landing app, to the configured host.
        if request.headers.get("host") != urlsplit(web_origin()).netloc:
            return Response(status_code=400, headers=WEB_HEADERS)
        response = await call_next(request)
        response.headers.update(WEB_HEADERS)
        return response

    @app.exception_handler(HTTPException)
    async def problem(request: Request, exc: HTTPException):
        if exc.status_code == 401 and request.method == "GET" and request.url.path.startswith("/app"):
            return redirect("/login?" + urlencode({"next": continuation(request.url.path)}))
        return page("Request not completed", f'<p role="alert">{escape(str(exc.detail))}</p><a href="/login">Sign in</a>', status=exc.status_code)

    @app.get("/health")
    async def health():
        return {"status": "ok", "service": "python-web-preview"}

    @app.get("/assets/python-web.css")
    async def web_css():
        return Response(".web-main{text-align:left;max-width:52rem;justify-content:flex-start}.web-main h1{font-size:2rem}.web-form{display:grid;gap:.8rem;max-width:30rem;margin:1rem 0}.web-form label{display:grid;gap:.3rem}.web-form input{font:inherit;padding:.65rem;background:var(--surface);color:var(--fg);border:1px solid var(--border);border-radius:.5rem}.web-form button{font:inherit;cursor:pointer}.web-main a{text-decoration:underline}.web-main li{margin:.5rem 0;overflow-wrap:anywhere}.web-main pre{white-space:pre-wrap;overflow-wrap:anywhere}", media_type="text/css")

    @app.get("/login")
    async def login_page(request: Request):
        csrf = csrf_value(request)
        destination = continuation(request.query_params.get("next"))
        inputs = hidden("next", destination) + field("Email", "email", "email", extra='autocomplete="email"') + field("Password", "password", "password", extra='autocomplete="current-password"')
        return page("Sign in", form("/login", csrf, inputs, "Sign in") + '<p><a href="/signup">Create account</a> · <a href="/forgot-password">Forgot password?</a></p>', csrf=csrf)

    @app.post("/login")
    async def login(request: Request):
        values = await fields(request)
        data = await auth.call("POST", "/token", params={"grant_type": "password"}, body={"email": email_address(values), "password": password(values)})
        identifier = await auth.start(data)
        return session_response(request, auth, identifier, continuation(values.get("next")))

    @app.get("/signup")
    async def signup_page(request: Request):
        csrf = csrf_value(request)
        inputs = field("Full name", "name", extra='minlength="2" maxlength="120"') + field("Email", "email", "email") + field("Password", "password", "password", extra='minlength="12" autocomplete="new-password"') + field("Confirm password", "confirm", "password", extra='autocomplete="new-password"')
        return page("Create your account", form("/signup", csrf, inputs, "Create account") + '<p><a href="/login">Sign in</a></p>', csrf=csrf)

    @app.post("/signup")
    async def signup(request: Request):
        values = await fields(request)
        name = values.get("name", "").strip()
        if not 2 <= len(name) <= 120:
            raise HTTPException(400, "Enter your full name")
        email, secret = email_address(values), password(values, new=True)
        identifier, challenge = auth.begin_flow(False)
        try:
            data = await auth.call("POST", "/signup", params={"redirect_to": web_origin() + "/auth/callback"}, body={"email": email, "password": secret, "data": {"display_name": name}, **challenge})
            if data.get("access_token"):
                session = await auth.start(data)
                auth.flows.pop(identifier, None)
                return session_response(request, auth, session, "/app")
        except HTTPException:
            auth.flows.pop(identifier, None)
            raise
        response = page("Check your email", "<p>Check your inbox for a verification link. Open it in this browser.</p>")
        set_cookie(response, FLOW_COOKIE, identifier, FLOW_SECONDS)
        return response

    @app.get("/forgot-password")
    async def forgot_page(request: Request):
        csrf = csrf_value(request)
        return page("Reset password", form("/forgot-password", csrf, field("Email", "email", "email"), "Send recovery email"), csrf=csrf)

    @app.post("/forgot-password")
    async def forgot(request: Request):
        values = await fields(request)
        email = email_address(values)
        identifier, challenge = auth.begin_flow(True)
        try:
            await auth.call("POST", "/recover", params={"redirect_to": web_origin() + "/auth/callback"}, body={"email": email, **challenge})
        except HTTPException as exc:
            if exc.status_code != 401:
                auth.flows.pop(identifier, None)
                raise
        response = page("Check your email", "<p>If the account exists, a recovery email has been requested. Open the link in this browser.</p>")
        set_cookie(response, FLOW_COOKIE, identifier, FLOW_SECONDS)
        return response

    @app.get("/auth/callback")
    async def callback(request: Request):
        identifier, recovery = await auth.exchange(request, request.query_params.get("code", ""))
        return session_response(request, auth, identifier, "/reset-password" if recovery else "/app")

    @app.get("/reset-password")
    async def reset_page(request: Request):
        await auth.current(request, recovery=True)
        csrf = csrf_value(request)
        inputs = field("Password", "password", "password", extra='minlength="12" autocomplete="new-password"') + field("Confirm password", "confirm", "password")
        return page("New password", form("/reset-password", csrf, inputs, "Update password"), csrf=csrf)

    @app.post("/reset-password")
    async def reset(request: Request):
        values = await fields(request)
        session = await auth.current(request, recovery=True)
        await auth.call("PUT", "/user", bearer=session.access, body={"password": password(values, new=True)})
        auth.sessions.pop(request.cookies.get(SESSION_COOKIE, ""), None)
        response = page("Password updated", '<p>Sign in with your new password.</p><a href="/login">Sign in</a>')
        clear_cookie(response, SESSION_COOKIE)
        return response

    @app.post("/auth/signout")
    async def signout(request: Request):
        await fields(request)
        session = auth.sessions.pop(request.cookies.get(SESSION_COOKIE, ""), None)
        response = redirect("/login")
        if session:
            try:
                await auth.call("POST", "/logout", bearer=session.access, params={"scope": "local"})
            except HTTPException:
                response = page("Signed out locally", "<p>Remote sign-out could not be confirmed.</p>")
        for name in (SESSION_COOKIE, CSRF_COOKIE, FLOW_COOKIE):
            clear_cookie(response, name)
        return response

    @app.get("/app")
    async def dashboard(request: Request):
        session = await auth.current(request)
        data = await core(core_transport, session, "GET", "/v1/dashboard/summary")
        name = (data.get("workspace") or {}).get("name", "No active workspace")
        count = data.get("visible_workspace_count", 0)
        return page("Dashboard", f'<p>Active workspace: {escape(str(name))}</p><p>Visible workspaces: {escape(str(count))}</p>', csrf=csrf_value(request), private=True)

    @app.get("/app/profile")
    async def profile(request: Request):
        session = await auth.current(request)
        data = await core(core_transport, session, "GET", "/v1/profile")
        name = (data.get("profile") or {}).get("display_name") or ""
        csrf = csrf_value(request)
        inputs = field("Display name", "display_name", extra='maxlength="120" value="' + escape(str(name), quote=True) + '"')
        return page("Profile", form("/app/profile", csrf, inputs, "Save profile"), csrf=csrf, private=True)

    @app.post("/app/profile")
    async def save_profile(request: Request):
        values = await fields(request)
        session = await auth.current(request)
        name = values.get("display_name", "").strip()
        if not 1 <= len(name) <= 120:
            raise HTTPException(400, "Enter a display name")
        await core(core_transport, session, "PATCH", "/v1/profile", {"display_name": name})
        return redirect("/app/profile")

    @app.get("/app/workspaces")
    async def workspaces(request: Request):
        session = await auth.current(request)
        data = await core(core_transport, session, "GET", "/v1/workspaces")
        rows = []
        for membership in data.get("workspaces", []):
            workspace = membership.get("workspaces") or {}
            identifier = UUID(membership["workspace_id"])
            rows.append(f'<li><a href="/app/workspaces/{identifier}">{escape(str(workspace.get("name", "Workspace")))}</a> · {escape(str(membership.get("role", "")))}</li>')
        csrf = csrf_value(request)
        inputs = field("Organization name", "name") + field("Organization slug", "slug") + field("Workspace name", "workspaceName")
        return page("Workspaces", '<ul>' + "".join(rows) + '</ul>' + form("/app/workspaces", csrf, inputs, "Create organization workspace"), csrf=csrf, private=True)

    @app.post("/app/workspaces")
    async def create_workspace(request: Request):
        values = await fields(request)
        session = await auth.current(request)
        body = {key: values.get(key, "").strip() for key in ("name", "slug", "workspaceName")}
        await core(core_transport, session, "POST", "/v1/workspaces", body)
        return redirect("/app/workspaces")

    @app.get("/app/workspaces/{workspace_id}")
    async def workspace(request: Request, workspace_id: UUID):
        session = await auth.current(request)
        data = await core(core_transport, session, "GET", f"/v1/workspaces/{workspace_id}")
        title = str(data.get("workspace", {}).get("name", "Workspace"))
        return page(title, '<p>Workspace details are available through the caller-authorized core.</p><a href="/app/workspaces">Back to workspaces</a>', csrf=csrf_value(request), private=True)

    app.mount("/", landing_app)
    return app


app = create_app()

"""Caller-scoped account, invitation and avatar parity for the loopback web.

No service-role key or arbitrary upstream endpoint is accepted. Supabase
RLS and the existing lifecycle RPCs remain authoritative. Invitations in
this preview are explicit manual links; no email transport is invoked.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
from datetime import UTC, datetime, timedelta
from email import policy
from email.parser import BytesParser
from html import escape
from urllib.parse import urlencode
from uuid import UUID, uuid4

import httpx
from fastapi import HTTPException, Request
from fastapi.responses import Response

from web_auth import CSRF_COOKIE, clear_cookie, local_origin, public_key, set_cookie, valid_id, web_origin

INVITE_COOKIE = "tf-preview-invitation"
THEME_COOKIE = "tf-preview-theme"
INVITE_ROLES = ("admin", "manager", "member", "viewer")
THEMES = ("system", "light", "dark")
MAX_IMAGE = 2 * 1024 * 1024


def e(value):
    return escape(str(value), quote=True)


def link(path, label):
    return f'<a href="{e(path)}">{e(label)}</a>'


def select(label, name, options, selected=None):
    return f'<label>{e(label)}<select name="{name}" required>' + ''.join(f'<option value="{e(option)}"{" selected" if option == selected else ""}>{e(option)}</option>' for option in options) + '</select></label>'


def error(status=400, detail="Invalid account request"):
    raise HTTPException(status, detail)


def uuid_value(value, *, upstream=False):
    try:
        if isinstance(value, str) and str(UUID(value)) == value:
            return value
    except ValueError:
        pass
    error(502 if upstream else 400, "Invalid record identity")


def invite_token(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]{32,512}", value):
        error(400, "Invitation is invalid or expired")
    return value


def profile_preferences(value):
    if not isinstance(value, str) or len(value.encode('utf-8')) > 16384:
        error(400, "Preferences must be a JSON object of at most 16 KiB")
    def object_pairs(pairs):
        result = {}
        for key, item in pairs:
            if key in result:
                raise ValueError('Duplicate key')
            result[key] = item
        return result
    def reject_constant(_):
        raise ValueError('Invalid constant')
    try:
        result = json.loads(value, object_pairs_hook=object_pairs, parse_constant=reject_constant)
        if not isinstance(result, dict):
            raise ValueError('Expected object')
        json.dumps(result, allow_nan=False, ensure_ascii=False).encode('utf-8')
        return result
    except (ValueError, UnicodeError, RecursionError):
        error(400, "Preferences must be a valid JSON object")


def avatar_format(data):
    if not 4 <= len(data) <= MAX_IMAGE:
        return None
    if len(data) >= 24 and data[:8] == b'\x89PNG\r\n\x1a\n' and data[12:16] == b'IHDR':
        return 'png', 'image/png'
    if data[:3] == b'\xff\xd8\xff' and data[-2:] == b'\xff\xd9':
        return 'jpg', 'image/jpeg'
    if len(data) >= 16 and data[:4] == b'RIFF' and data[8:12] == b'WEBP':
        return 'webp', 'image/webp'
    return None


def own_avatar(user, value):
    return isinstance(value, str) and re.fullmatch(re.escape(str(user)) + r'/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)', value) is not None


async def avatar_form(request):
    if request.headers.get('origin') != web_origin():
        error(403, 'Invalid request origin')
    content_type = request.headers.get('content-type', '')
    if not content_type.isascii() or len(content_type) > 256 or '\r' in content_type or '\n' in content_type or not content_type.lower().startswith('multipart/form-data;'):
        error(415, 'Expected multipart form data')
    data = bytearray()
    async for chunk in request.stream():
        data.extend(chunk)
        if len(data) > MAX_IMAGE + 8192:
            error(413, 'Avatar exceeds 2 MiB')
    try:
        message = BytesParser(policy=policy.default).parsebytes(('Content-Type: ' + content_type + '\r\nMIME-Version: 1.0\r\n\r\n').encode('ascii') + data)
        if message.defects or not message.is_multipart():
            raise ValueError('Invalid multipart')
        parts = list(message.iter_parts())
        if len(parts) != 2:
            raise ValueError('Unexpected parts')
        result = {}
        for part in parts:
            name = part.get_param('name', header='content-disposition')
            if (part.defects or part.is_multipart() or part.get_content_disposition() != 'form-data'
                    or len(part.get_all('Content-Disposition', [])) != 1 or part.get('Content-Transfer-Encoding')
                    or name not in ('csrf', 'avatar') or name in result):
                raise ValueError('Invalid form part')
            result[name] = part.get_payload(decode=True)
        csrf = result['csrf'].decode('ascii')
        image = result['avatar']
    except (ValueError, KeyError, TypeError, AttributeError, UnicodeError):
        error(400, 'Invalid avatar form')
    cookie = request.cookies.get(CSRF_COOKIE, '')
    if not valid_id(cookie) or not valid_id(csrf) or not hmac.compare_digest(cookie, csrf):
        error(403, 'Invalid form token')
    if avatar_format(image) is None:
        error(400, 'PNG/JPEG/WebP up to 2 MiB only')
    return image


class CallerAPI:
    def __init__(self, transport=None):
        self.transport = transport

    async def call(self, session, method, path, *, params=None, body=None, content=None, extra_headers=None, binary=False, limit=256*1024):
        origin = local_origin(os.getenv('SUPABASE_URL', ''))
        key = os.getenv('SUPABASE_PUBLIC_KEY', '')
        if not public_key(key):
            error(503, 'Account service unavailable')
        headers = {'apikey': key, 'Authorization': 'Bearer ' + session.access, **(extra_headers or {})}
        try:
            async with httpx.AsyncClient(base_url=origin, transport=self.transport, timeout=10, follow_redirects=False, trust_env=False) as client:
                async with client.stream(method, path, params=params, headers=headers, json=body, content=content) as response:
                    if not response.is_success:
                        if response.status_code in (400, 401, 403, 404, 409, 410, 429):
                            error(response.status_code, 'Account request rejected')
                        error(503, 'Account request could not be confirmed. Reload before retrying.')
                    raw = bytearray()
                    async for chunk in response.aiter_bytes():
                        raw.extend(chunk)
                        if len(raw) > limit:
                            error(502, 'Account response too large')
            return bytes(raw) if binary else json.loads(raw) if raw else None
        except (httpx.HTTPError, ValueError, UnicodeError, RecursionError):
            error(503, 'Account request could not be confirmed. Reload before retrying.')

    async def rpc(self, session, name, body):
        # Every name is selected by fixed route code, never a form field.
        if name not in {'accept_workspace_invitation', 'reject_workspace_invitation', 'resend_workspace_invitation', 'reserve_profile_avatar', 'retire_profile_avatar', 'finish_own_profile_avatar_cleanup'}:
            error(500, 'Unsupported operation')
        return await self.call(session, 'POST', '/rest/v1/rpc/' + name, body=body)

    async def avatar(self, session):
        rows = await self.call(session, 'GET', '/rest/v1/profiles', params={'select': 'user_id,avatar_path', 'user_id': 'eq.' + str(session.user_id), 'limit': '2'})
        if not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict) or rows[0].get('user_id') != str(session.user_id):
            error(503, 'Profile unavailable')
        value = rows[0].get('avatar_path')
        if value is not None and not own_avatar(session.user_id, value):
            error(503, 'Avatar path requires reconciliation')
        return value

    async def cas(self, session, previous, replacement):
        rows = await self.call(session, 'PATCH', '/rest/v1/profiles', params={'select': 'user_id,avatar_path', 'user_id': 'eq.' + str(session.user_id), 'avatar_path': 'is.null' if previous is None else 'eq.' + previous}, body={'avatar_path': replacement}, extra_headers={'Prefer': 'return=representation'})
        if rows == []:
            return False
        if rows != [{'user_id': str(session.user_id), 'avatar_path': replacement}]:
            error(503, 'Avatar transition could not be confirmed')
        return True

    async def retire(self, session, path):
        if path is None:
            return True
        if not own_avatar(session.user_id, path):
            return False
        try:
            if await self.rpc(session, 'retire_profile_avatar', {'p_path': path}) is not True:
                return False
            await self.call(session, 'DELETE', '/storage/v1/object/profile-avatars', body={'prefixes': [path]})
            return await self.rpc(session, 'finish_own_profile_avatar_cleanup', {'p_path': path}) is True
        except HTTPException:
            return False

    async def invitations(self, session, workspace, invitation=None):
        params = {'select': 'id,workspace_id,invited_email,role,status,expires_at', 'workspace_id': 'eq.' + workspace, 'status': 'eq.pending', 'limit': '100', 'order': 'created_at.desc'}
        if invitation:
            params.update(id='eq.' + invitation, limit='2')
        rows = await self.call(session, 'GET', '/rest/v1/invitations', params=params)
        if not isinstance(rows, list) or len(rows) > (1 if invitation else 100):
            error(502, 'Invalid invitation list')
        for row in rows:
            if (not isinstance(row, dict) or row.get('workspace_id') != workspace or row.get('status') != 'pending'
                    or row.get('role') not in INVITE_ROLES or not isinstance(row.get('invited_email'), str)
                    or (invitation and row.get('id') != invitation)):
                error(502, 'Invalid invitation scope')
            uuid_value(row.get('id'), upstream=True)
        return rows


def theme_css(theme):
    if theme == 'light':
        return ':root{color-scheme:light;--bg:#f7f8fc;--fg:#0f172a;--muted:#475569;--border:#d8deeb;--surface:#fff;--accent:#5b36b8;--button-text:#fff;--highlight:#0759bf}'
    if theme == 'dark':
        return ':root{color-scheme:dark;--bg:#101522;--fg:#e2e8f0;--muted:#b3bfd0;--border:#374151;--surface:#192030;--accent:#b6a2ff;--button-text:#171126;--highlight:#8ac1ff}'
    return ''


def install_account_routes(app, auth, visible, transport, *, render, form, hidden, csrf_value, read_form, redirect):
    api = CallerAPI(transport)

    def ui(request, title, content):
        return render(title, content, csrf=csrf_value(request), private=True)

    def action(request, path, fields, label):
        return form(path, csrf_value(request), fields, label)

    async def administrator(request, workspace_id):
        session = await auth.current(request)
        membership = (await visible(session)).get(workspace_id)
        if membership is None:
            error(404, 'Workspace not found')
        if membership['role'] not in ('owner', 'admin') or membership['workspaces']['kind'] != 'organization':
            error(403, 'Organization administrator required')
        return session

    def require_invitations():
        if os.getenv('PYTHON_WEB_INVITATIONS_ENABLED') != 'true':
            error(404, 'Local invitation preview is disabled')

    @app.get('/app/account-settings')
    async def account_settings(request: Request):
        session = await auth.current(request)
        identity = await auth.call('GET', '/user', bearer=session.access)
        if identity.get('id') != str(session.user_id) or not identity.get('email_confirmed_at'):
            error(401, 'Verified identity required')
        theme = request.cookies.get(THEME_COOKIE, 'system')
        content = '<p>Sign-in email: ' + e(identity.get('email') or 'Unavailable') + '</p><p>Verified account.</p>'
        content += action(request, '/app/account-settings/theme', select('Appearance theme', 'theme', THEMES, theme), 'Save appearance')
        content += '<p>' + link('/app/profile', 'Edit profile') + ' · ' + link('/forgot-password', 'Request password recovery') + ' · ' + link('/app/ai-settings', 'Gemini connection') + '</p>'
        return ui(request, 'Account settings', content)

    @app.post('/app/account-settings/theme')
    async def account_theme(request: Request):
        values = await read_form(request)
        await auth.current(request)
        if set(values) != {'theme'} or values['theme'] not in THEMES:
            error()
        response = redirect('/app/account-settings')
        set_cookie(response, THEME_COOKIE, values['theme'], 365*24*3600)
        return response

    @app.get('/app/help')
    async def help_page(request: Request):
        await auth.current(request)
        content = '<h2>Account and workspace</h2><p>Choose a workspace on the dashboard. Workspace owners and administrators can manage their teams.</p><h2>AI models</h2><p>One user-owned Gemini connection is supported. Live inference remains disabled until eligibility and runtime acceptance.</p><h2>Local preview</h2><p>Server sessions are local and expire on restart. Synthetic AI execution is limited to disposable CI.</p>'
        return ui(request, 'Help and support', content)

    @app.get('/app/profile/avatar')
    async def get_avatar(request: Request):
        session = await auth.current(request)
        path = await api.avatar(session)
        if path is None:
            error(404, 'Avatar not set')
        data = await api.call(session, 'GET', '/storage/v1/object/profile-avatars/' + path, binary=True, limit=MAX_IMAGE)
        kind = avatar_format(data)
        if kind is None or not path.endswith('.' + kind[0]):
            error(502, 'Avatar unavailable')
        return Response(data, media_type=kind[1], headers={'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'})

    @app.post('/app/profile/avatar')
    async def upload_avatar(request: Request):
        session = await auth.current(request)
        data = await avatar_form(request)
        extension, mime = avatar_format(data)
        previous = await api.avatar(session)
        path = str(session.user_id) + '/' + str(uuid4()) + '.' + extension
        if await api.rpc(session, 'reserve_profile_avatar', {'p_path': path}) is not True:
            error(503, 'Avatar reservation failed')
        try:
            await api.call(session, 'POST', '/storage/v1/object/profile-avatars/' + path, content=data, extra_headers={'Content-Type': mime, 'x-upsert': 'false'})
        except HTTPException:
            # A newly reserved, never-published object may be retired. The
            # ledger continues to track uncertain uploads even if removal fails.
            await api.retire(session, path)
            error(503, 'Avatar upload not confirmed. Reload before retrying.')
        if not await api.cas(session, previous, path):
            await api.retire(session, path)
            error(409, 'Avatar changed in another session. Reload before retrying.')
        if not await api.retire(session, previous):
            return ui(request, 'Avatar saved', '<p>Avatar updated. Previous object cleanup is pending.</p>' + link('/app/profile', 'Back to profile'))
        return redirect('/app/profile')

    @app.post('/app/profile/avatar/remove')
    async def remove_avatar(request: Request):
        values = await read_form(request)
        session = await auth.current(request)
        if values != {'confirm': 'yes'}:
            error(400, 'Confirm avatar removal')
        previous = await api.avatar(session)
        if previous is None:
            return redirect('/app/profile')
        if not await api.cas(session, previous, None):
            error(409, 'Avatar changed in another session. Reload before retrying.')
        if not await api.retire(session, previous):
            return ui(request, 'Avatar removed', '<p>Avatar detached. Object cleanup is pending.</p>' + link('/app/profile', 'Back to profile'))
        return redirect('/app/profile')

    @app.get('/app/workspaces/{workspace_id}/invitations')
    async def invitation_list(request: Request, workspace_id: UUID):
        require_invitations()
        session = await administrator(request, workspace_id)
        path = f'/app/workspaces/{workspace_id}/invitations'
        rows = await api.invitations(session, str(workspace_id))
        content = '<p>Local preview links only. Email delivery is not configured in this Python preview.</p>'
        content += action(request, path, '<label>Invitee email<input name="email" type="email" maxlength="254" required></label>' + select('Role', 'role', INVITE_ROLES, 'member'), 'Create invitation')
        for row in rows:
            identifier = uuid_value(row['id'], upstream=True)
            content += '<section><p>' + e(row['invited_email']) + ' · ' + e(row['role']) + ' · expires ' + e(row['expires_at']) + '</p>'
            for operation, label in (('resend', 'Rotate invitation link'), ('revoke', 'Revoke invitation')):
                content += action(request, path + '/' + identifier + '/' + operation, '<label><input type="checkbox" name="confirm" value="yes" required>Confirm ' + e(label.lower()) + '</label>', label)
            content += '</section>'
        return ui(request, 'Workspace invitations', content)

    def show_invitation(request, workspace_id, token):
        url = web_origin() + '/invite/accept?' + urlencode({'token': token})
        content = '<p>Invitation created or rotated. This one-time link is shown only in this response. Share it only with the intended invitee. No email was sent.</p><p>' + link(url, 'Open invitation link') + '</p><p><code>' + e(url) + '</code></p>'
        return ui(request, 'Invitation link', content + link(f'/app/workspaces/{workspace_id}/invitations', 'Back to invitations'))

    @app.post('/app/workspaces/{workspace_id}/invitations')
    async def create_invitation(request: Request, workspace_id: UUID):
        require_invitations()
        values = await read_form(request)
        session = await administrator(request, workspace_id)
        if set(values) != {'email', 'role'} or values['role'] not in INVITE_ROLES:
            error()
        email = values['email'].strip().lower()
        if len(email) > 254 or re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email) is None:
            error(400, 'Invalid invitee email')
        token = secrets.token_urlsafe(32)
        body = {'workspace_id': str(workspace_id), 'invited_email': email, 'role': values['role'], 'token_hash': hashlib.sha256(token.encode()).hexdigest(), 'expires_at': (datetime.now(UTC) + timedelta(days=7)).isoformat(), 'invited_by': str(session.user_id)}
        rows = await api.call(session, 'POST', '/rest/v1/invitations', params={'select': 'id,workspace_id,invited_email,role,status'}, body=body, extra_headers={'Prefer': 'return=representation'})
        if (not isinstance(rows, list) or len(rows) != 1 or not isinstance(rows[0], dict)
                or any(rows[0].get(key) != body[key] for key in ('workspace_id', 'invited_email', 'role')) or rows[0].get('status') != 'pending'):
            error(503, 'Invitation creation not confirmed. Reload before retrying.')
        uuid_value(rows[0].get('id'), upstream=True)
        return show_invitation(request, workspace_id, token)

    @app.post('/app/workspaces/{workspace_id}/invitations/{invitation_id}/{operation}')
    async def change_invitation(request: Request, workspace_id: UUID, invitation_id: UUID, operation: str):
        require_invitations()
        values = await read_form(request)
        session = await administrator(request, workspace_id)
        if values != {'confirm': 'yes'} or operation not in ('resend', 'revoke'):
            error()
        rows = await api.invitations(session, str(workspace_id), str(invitation_id))
        if not rows:
            error(404, 'Invitation not found')
        if operation == 'revoke':
            result = await api.call(session, 'PATCH', '/rest/v1/invitations', params={'select': 'id,status', 'id': 'eq.' + str(invitation_id), 'workspace_id': 'eq.' + str(workspace_id), 'status': 'eq.pending'}, body={'status': 'revoked'}, extra_headers={'Prefer': 'return=representation'})
            if result != [{'id': str(invitation_id), 'status': 'revoked'}]:
                error(409, 'Revocation not confirmed. Reload before retrying.')
            return redirect(f'/app/workspaces/{workspace_id}/invitations')
        token = secrets.token_urlsafe(32)
        if await api.rpc(session, 'resend_workspace_invitation', {'p_invitation_id': str(invitation_id), 'p_token_hash': hashlib.sha256(token.encode()).hexdigest(), 'p_expires_at': (datetime.now(UTC) + timedelta(days=7)).isoformat()}) is not True:
            error(409, 'Invitation rotation not confirmed')
        return show_invitation(request, workspace_id, token)

    @app.get('/invite/accept')
    async def invite_accept_page(request: Request):
        require_invitations()
        token = request.query_params.get('token')
        if token is not None:
            if len(request.query_params.multi_items()) != 1:
                error()
            response = redirect('/invite/accept')
            set_cookie(response, INVITE_COOKIE, invite_token(token), 15*60)
            return response
        if not request.cookies.get(INVITE_COOKIE):
            return render('Workspace invitation', '<p>Open a valid invitation link.</p>')
        invite_token(request.cookies[INVITE_COOKIE])
        try:
            await auth.current(request)
        except HTTPException as exc:
            if exc.status_code != 401:
                raise
            return render('Workspace invitation', '<p>Sign in with the invited email address.</p>' + link('/login?next=%2Finvite%2Faccept', 'Sign in') + ' · ' + link('/signup', 'Create account'))
        content = '<p>Confirm whether to join the workspace. The database verifies the recipient and token.</p>'
        content += action(request, '/invite/accept/accept', '', 'Accept invitation') + action(request, '/invite/accept/reject', '<label><input type="checkbox" name="confirm" value="yes" required>Confirm decline</label>', 'Decline invitation')
        return ui(request, 'Workspace invitation', content)

    @app.post('/invite/accept/{operation}')
    async def respond_invitation(request: Request, operation: str):
        require_invitations()
        values = await read_form(request)
        session = await auth.current(request)
        if operation not in ('accept', 'reject') or values != ({} if operation == 'accept' else {'confirm': 'yes'}):
            error()
        token = invite_token(request.cookies.get(INVITE_COOKIE))
        result = await api.rpc(session, 'accept_workspace_invitation' if operation == 'accept' else 'reject_workspace_invitation', {'invitation_token': token})
        if result is None:
            error(410, 'Invitation is invalid or expired')
        workspace = UUID(uuid_value(result, upstream=True))
        if operation == 'accept':
            # The RPC has returned successfully; do not repeat it if selection
            # refresh is temporarily unavailable. Dashboard revalidates scope.
            auth.select_workspace(session, workspace)
        response = redirect('/app') if operation == 'accept' else ui(request, 'Invitation declined', link('/app', 'Back to dashboard'))
        clear_cookie(response, INVITE_COOKIE)
        return response

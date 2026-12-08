"""Python UI for explicit, caller-scoped AI core contracts.

The public web process never imports provider transports or database brokers.
Only the core may authorize or execute a request. Synthetic execution remains
restricted to the existing disposable GitHub-hosted environment.
"""

import json
import os
import re
from datetime import UTC, datetime, timedelta
from html import escape
from urllib.parse import urlencode
from uuid import UUID, uuid4

from fastapi import HTTPException, Request

from web_stream import RunStreams, panel

MODELS = ("fixture/alpha", "fixture/beta", "fixture/slow")
TERMINAL = {"succeeded", "failed", "cancelled", "reconciliation_required"}
STATES = TERMINAL | {"queued", "running"}
PROVIDERS = ("gemini", "openrouter", "groq", "deepseek")
MODALITIES = ("text", "image", "audio", "video", "file", "embeddings", "rerank", "speech", "transcription", "decisions")
FEATURES = {"integrations": "Integrations", "research": "Research", "coding": "Coding", "documents": "Documents", "data": "Data analysis", "chat": "Chat", "compare": "Compare", "agents": "Agent Studio", "agent-teams": "Agent teams", "workflows": "Workflows", "approvals": "Approvals", "local-ai": "Local AI", "gemini-chat": "Gemini chat", "gemini-compare": "Gemini comparison", "gemini-agents": "Gemini Agent Studio", "gemini-context": "Gemini private context", "knowledge": "Knowledge and memory", "ai-settings": "Gemini connection", "activity": "Workspace activity", "usage": "Workspace usage", "team": "Workspace team", "settings": "Workspace settings"}


def e(value: object) -> str:
    return escape(str(value), quote=True)


def link(path: str, label: object) -> str:
    return f'<a href="{e(path)}">{e(label)}</a>'


def query(path: str, **params) -> str:
    return path + "?" + urlencode(params)


def invalid():
    raise HTTPException(400, "Invalid form or filter")


def bad_core():
    raise HTTPException(502, "Unexpected core response. Reload before retrying.")


def uid(value: object, *, upstream=False) -> str:
    try:
        if isinstance(value, str) and str(UUID(value)) == value:
            return value
    except ValueError:
        pass
    bad_core() if upstream else invalid()


def text(value: object, limit: int) -> str:
    if not isinstance(value, str) or not value.strip() or len(value.encode("utf-8")) > limit:
        invalid()
    return value


def choice(value: object, choices) -> str:
    if value not in choices:
        invalid()
    return value


def integer(value: str, low: int, high: int) -> int:
    if not re.fullmatch(r"[0-9]{1,10}", value or "") or not low <= int(value) <= high:
        invalid()
    return int(value)


def exact(values: dict, *keys: str) -> None:
    if set(values) != set(keys):
        invalid()


def rows(value: object, maximum=100) -> list:
    if not isinstance(value, list) or len(value) > maximum or any(not isinstance(row, dict) for row in value):
        bad_core()
    return value


def record(value: object) -> dict:
    if not isinstance(value, dict):
        bad_core()
    return value


def bound(value: object, workspace: str, identifier: str | None = None) -> dict:
    row = record(value)
    if row.get("workspace_id") != workspace or (identifier is not None and row.get("id") != identifier):
        bad_core()
    uid(row.get("id"), upstream=True)
    return row


def input_box(label, name, value="", *, kind="text", limit=120, min_value=None, max_value=None):
    limits = f'maxlength="{limit}"' if kind != "number" else f'min="{min_value}" max="{max_value}" step="1"'
    return f'<label>{e(label)}<input name="{name}" type="{kind}" value="{e(value)}" {limits} required></label>'


def area(label, name, limit, value=""):
    return f'<label>{e(label)}<textarea name="{name}" maxlength="{limit}" rows="5" required>{e(value)}</textarea></label>'


def select(label, name, options, selected=None):
    return f'<label>{e(label)}<select name="{name}" required>' + "".join(
        f'<option value="{e(value)}"{" selected" if value == selected else ""}>{e(value)}</option>' for value in options
    ) + '</select></label>'


def confirm(label="Confirm action"):
    return f'<label><input type="checkbox" name="confirm" value="yes" required>{e(label)}</label>'


def listing(items):
    return '<ul>' + ''.join('<li>' + item + '</li>' for item in items) + '</ul>' if items else '<p>No records yet.</p>'


def offline_available():
    return (os.getenv("PYTHON_OFFLINE_EXECUTION_ENABLED") == "true"
            and os.getenv("RUNNER_ENVIRONMENT") == "github-hosted"
            and os.getenv("SUPABASE_URL", "").rstrip("/") in {"http://127.0.0.1:55433", "http://localhost:55433"})


def knowledge_available():
    return offline_available() or (os.getenv('PYTHON_SEMANTIC_KNOWLEDGE_ENABLED') == 'true'
        and os.getenv('PYTHON_OFFLINE_EXECUTION_ENABLED') != 'true')


def enabled(name):
    return os.getenv(name) == "true"


def gemini_status(value):
    row = record(value)
    if (set(row) != {"state", "revision", "model_id", "updated_at", "verified_until", "inference_enabled"}
            or row["state"] not in {"disconnected", "pending_verification", "credential_verified", "verification_expired"}
            or type(row["revision"]) is not int or not 0 <= row["revision"] <= 2147483647
            or row["inference_enabled"] is not False
            or (row["model_id"] is not None and (not isinstance(row["model_id"], str) or not re.fullmatch(r"models/[a-zA-Z0-9._-]{1,193}", row["model_id"])))):
        bad_core()
    return row


def install_ai_routes(app, auth, invoke, visible, *, render, form, hidden, csrf_value, read_form, redirect, invoke_local_stream=None):
    streams = RunStreams()

    async def access(request, workspace_id, *, admin=False):
        session = await auth.current(request)
        row = (await visible(session)).get(workspace_id)
        if row is None:
            raise HTTPException(404, "Workspace not found")
        if admin and row["role"] not in ("owner", "admin"):
            raise HTTPException(403, "Workspace administrator required")
        return session, row

    def workspace_path(workspace_id, suffix):
        return f"/app/workspaces/{workspace_id}/{suffix}"

    def ui(request, title, content, *, row=None):
        if row is not None:
            content = '<p>Workspace: ' + e(row["workspaces"]["name"]) + '</p>' + content
        return render(title, content, csrf=csrf_value(request), private=True)

    def offline_notice(request, title, row):
        content = '<p role="status">Synthetic execution is disabled in this environment. Hosted inference is not enabled.</p>' + link('/app/ai-settings', 'Gemini connection settings')
        if title in ('Chat', 'Agent Studio') and enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED'):
            content += '<p>Explicit local inference is available. It is not a hosted-model fallback.</p>'
            content += link('/app/local-ai', 'Open Local AI and local agent team')
            if durable_local_available():
                content += '<p>'+link(workspace_path(row['workspace_id'],'local-runs'),'Open saved local chat and agent team runs')+'</p>'
        if title == 'Chat' and enabled('THINKFRAME_GEMINI_CHAT_ENABLED') and enabled('PYTHON_GEMINI_BYOK_ENABLED'):
            content += '<p>'+link('/app/gemini-chat','Open explicitly authorized Gemini chat')+'</p>'
        return ui(request, title, content, row=row)

    def require_offline():
        if not offline_available():
            raise HTTPException(404, "Synthetic execution is disabled")

    def action(request, path, inputs, label):
        return form(path, csrf_value(request), inputs, label)

    async def command(session, endpoint, workspace, operation, **body):
        result = record(await invoke(session, "POST", endpoint, {"workspace_id": workspace, "operation": operation, **body}))
        if result.get("operation") != operation or "data" not in result:
            bad_core()
        return result["data"]

    async def run_data(session, workspace, run_id):
        result = bound(await invoke(session, "GET", query(f"/v1/offline/runs/{run_id}", workspace_id=workspace)), workspace, run_id)
        if result.get("kind") not in ("chat_response", "comparison") or result.get("state") not in STATES:
            bad_core()
        return result

    def run_links(workspace, values):
        result = []
        for value in rows(values, 50):
            row = bound(value, workspace)
            result.append(link(workspace_path(workspace, 'runs/' + row['id']), row.get('state', 'Run')) + ' · ' + e(str(row.get('prompt', ''))[:100]))
        return listing(result)

    @app.get('/app/workspaces/{workspace_id}/chat')
    async def chat(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not offline_available():
            if gemini_chat_enabled():
                return redirect(workspace_path(workspace_id, 'gemini-chat'))
            return offline_notice(request, 'Chat', row)
        workspace = str(workspace_id)
        path = workspace_path(workspace, 'chat')
        threads = rows(await invoke(session, 'GET', query('/v1/offline/threads', workspace_id=workspace), array=True))
        content = '<p>Disposable synthetic conversations only.</p>' + action(request, path + '/new', hidden('id', str(uuid4())) + input_box('Conversation title', 'title'), 'Create conversation')
        content += listing([link(path + '/' + bound(thread, workspace)['id'], thread.get('title', 'Conversation')) for thread in threads])
        return ui(request, 'Chat', content, row=row)

    @app.post('/app/workspaces/{workspace_id}/chat/new')
    async def new_thread(request: Request, workspace_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'title')
        session, _ = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), uid(values['id'])
        result = await invoke(session, 'POST', '/v1/offline/threads', {'workspace_id': workspace, 'id': identifier, 'title': text(values['title'], 120)})
        bound(result, workspace, identifier)
        return redirect(workspace_path(workspace, 'chat/' + identifier))

    @app.get('/app/workspaces/{workspace_id}/chat/{thread_id}')
    async def thread(request: Request, workspace_id: UUID, thread_id: UUID):
        require_offline()
        session, row = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(thread_id)
        threads = rows(await invoke(session, 'GET', query('/v1/offline/threads', workspace_id=workspace), array=True))
        selected = next((item for item in threads if bound(item, workspace)['id'] == identifier), None)
        if selected is None:
            raise HTTPException(404, 'Conversation not found')
        runs = rows(await invoke(session, 'GET', query('/v1/offline/runs', workspace_id=workspace, thread_id=identifier), array=True), 50)
        if any(item.get('thread_id') != identifier or item.get('kind') != 'chat_response' for item in runs):
            bad_core()
        path = workspace_path(workspace, 'chat/' + identifier)
        inputs = hidden('id', str(uuid4())) + select('Synthetic model', 'model', MODELS) + area('Message', 'prompt', 4000)
        return ui(request, str(selected.get('title', 'Conversation')), '<p>Synthetic execution only.</p>' + run_links(workspace, runs) + action(request, path, inputs, 'Send message') + link(workspace_path(workspace, 'chat'), 'Back to conversations'), row=row)

    @app.post('/app/workspaces/{workspace_id}/chat/{thread_id}')
    async def chat_submit(request: Request, workspace_id: UUID, thread_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'model', 'prompt')
        session, _ = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), uid(values['id'])
        payload = {'workspace_id': workspace, 'id': identifier, 'thread_id': str(thread_id), 'prompt': text(values['prompt'], 4000), 'models': [choice(values['model'], MODELS)]}
        result = bound(await invoke(session, 'POST', '/v1/offline/runs', payload), workspace, identifier)
        if result.get('thread_id') != str(thread_id) or result.get('kind') != 'chat_response':
            bad_core()
        return redirect(workspace_path(workspace, 'runs/' + identifier))

    @app.get('/app/workspaces/{workspace_id}/compare')
    async def compare(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not offline_available():
            if gemini_chat_enabled():
                return redirect(workspace_path(workspace_id, 'gemini-compare'))
            return offline_notice(request, 'Compare', row)
        workspace = str(workspace_id)
        runs = rows(await invoke(session, 'GET', query('/v1/offline/runs', workspace_id=workspace), array=True), 50)
        content = '<p>Compare synthetic models only; no hosted inference.</p>' + action(request, workspace_path(workspace, 'compare'), hidden('id', str(uuid4())) + select('First model', 'first', MODELS, MODELS[0]) + select('Second model', 'second', MODELS, MODELS[1]) + select('Third model (optional)', 'third', ('none', *MODELS)) + area('Prompt', 'prompt', 4000), 'Compare models')
        return ui(request, 'Compare', content + run_links(workspace, [item for item in runs if item.get('kind') == 'comparison']), row=row)

    @app.post('/app/workspaces/{workspace_id}/compare')
    async def compare_submit(request: Request, workspace_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'first', 'second', 'third', 'prompt')
        session, _ = await access(request, workspace_id)
        models = [choice(values[key], MODELS) for key in ('first', 'second')]
        if values['third'] != 'none':
            models.append(choice(values['third'], MODELS))
        if len(models) != len(set(models)):
            invalid()
        workspace, identifier = str(workspace_id), uid(values['id'])
        result = bound(await invoke(session, 'POST', '/v1/offline/runs', {'workspace_id': workspace, 'id': identifier, 'prompt': text(values['prompt'], 4000), 'models': models}), workspace, identifier)
        if result.get('kind') != 'comparison' or result.get('thread_id') is not None:
            bad_core()
        return redirect(workspace_path(workspace, 'runs/' + identifier))

    @app.get('/app/workspaces/{workspace_id}/runs/{run_id}')
    async def offline_run(request: Request, workspace_id: UUID, run_id: UUID):
        require_offline()
        session, row = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(run_id)
        run = await run_data(session, workspace, identifier)
        path = workspace_path(workspace, 'runs/' + identifier)
        content = '<p role="status">State: ' + e(run['state']) + '</p><h2>Prompt</h2><pre>' + e(run.get('prompt', '')) + '</pre>'
        if run.get('deltas'):
            content += '<h2>Partial response</h2><pre>' + e(''.join(str(delta.get('text', '')) for delta in rows(run['deltas'], 128))) + '</pre>'
        if run.get('result') is not None:
            for lane in rows(record(run['result']).get('lanes'), 3):
                content += '<h2>' + e(lane.get('model_id')) + '</h2><pre>' + e(lane.get('text') or lane.get('error_code') or '') + '</pre>'
                if lane.get('usage'):
                    usage = record(lane['usage'])
                    content += '<p>Synthetic units: ' + e(usage.get('total_units')) + ' (not billed)</p>'
        if run.get('error_code'):
            content += '<p role="alert">' + e(run['error_code']) + '</p>'
        if run['state'] not in TERMINAL:
            content += panel(path)
            content += '<p>' + link(path, 'Refresh durable result') + '</p>' + action(request, path + '/cancel', confirm('Cancel this run'), 'Cancel run')
            if run['kind'] == 'comparison':
                for model in run.get('models', []):
                    if model in MODELS and model not in run.get('cancelled_models', []):
                        content += action(request, path + '/cancel', hidden('model', model) + confirm('Cancel ' + model), 'Cancel model')
        if run['kind'] == 'chat_response':
            thread_id = uid(run.get('thread_id'), upstream=True)
            content += '<p>' + link(workspace_path(workspace, 'chat/' + thread_id), 'Back to conversation') + '</p>'
            if run['state'] in TERMINAL:
                content += action(request, path + '/regenerate', hidden('id', str(uuid4())) + select('Synthetic model', 'model', MODELS, run.get('models', [None])[0]), 'Regenerate response')
        else:
            content += link(workspace_path(workspace, 'compare'), 'Back to comparisons')
        return ui(request, 'Run details', content, row=row)

    @app.get('/app/workspaces/{workspace_id}/runs/{run_id}/events')
    async def offline_events(request: Request, workspace_id: UUID, run_id: UUID):
        async def load():
            require_offline()
            session, _ = await access(request, workspace_id)
            return await run_data(session, str(workspace_id), str(run_id))

        return await streams.response(request, load)

    @app.get('/app/workspaces/{workspace_id}/agent-runs/{run_id}/events')
    async def agent_events(request: Request, workspace_id: UUID, run_id: UUID):
        async def load():
            require_offline()
            session, _ = await access(request, workspace_id)
            return bound(await command(session, '/v1/agents', str(workspace_id), 'read', id=str(run_id)), str(workspace_id), str(run_id))

        return await streams.response(request, load, agent=True)

    @app.post('/app/workspaces/{workspace_id}/runs/{run_id}/cancel')
    async def cancel_run(request: Request, workspace_id: UUID, run_id: UUID):
        require_offline()
        values = await read_form(request)
        if set(values) not in ({'confirm'}, {'confirm', 'model'}) or values['confirm'] != 'yes':
            invalid()
        session, _ = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(run_id)
        run = await run_data(session, workspace, identifier)
        payload = {'workspace_id': workspace}
        if 'model' in values:
            model = choice(values['model'], MODELS)
            if run['kind'] != 'comparison' or model not in run.get('models', []):
                invalid()
            payload['model'] = model
        result = record(await invoke(session, 'POST', f'/v1/offline/runs/{identifier}/cancel', payload))
        if result.get('status') not in {'CANCEL_REQUESTED', 'CANCELLED', 'SUCCEEDED', 'FAILED', 'RECONCILIATION_REQUIRED'}:
            bad_core()
        return redirect(workspace_path(workspace, 'runs/' + identifier))

    @app.post('/app/workspaces/{workspace_id}/runs/{run_id}/regenerate')
    async def regenerate(request: Request, workspace_id: UUID, run_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'model')
        session, _ = await access(request, workspace_id)
        workspace, original = str(workspace_id), str(run_id)
        run = await run_data(session, workspace, original)
        if run['kind'] != 'chat_response' or run['state'] not in TERMINAL:
            invalid()
        identifier = uid(values['id'])
        payload = {'workspace_id': workspace, 'id': identifier, 'thread_id': uid(run.get('thread_id'), upstream=True), 'prompt': text(run.get('prompt'), 4000), 'models': [choice(values['model'], MODELS)], 'regenerate_id': original}
        result = bound(await invoke(session, 'POST', '/v1/offline/runs', payload), workspace, identifier)
        if result.get('regenerate_id') != original or result.get('thread_id') != payload['thread_id']:
            bad_core()
        return redirect(workspace_path(workspace, 'runs/' + identifier))

    def agent_fields(agent):
        return (hidden('id', agent.get('id', str(uuid4()))) + hidden('version', str(agent.get('version', 0)))
                + input_box('Agent title', 'title', agent.get('title', '')) + area('Instructions', 'instructions', 2000, agent.get('instructions', ''))
                + select('Synthetic model', 'model', MODELS, agent.get('model'))
                + input_box('Step limit', 'steps', agent.get('step_limit', 3), kind='number', min_value=1, max_value=25)
                + input_box('Unit limit', 'units', agent.get('unit_limit', 8192), kind='number', min_value=1024, max_value=65536)
                + input_box('Timeout seconds', 'seconds', agent.get('timeout_seconds', 60), kind='number', min_value=10, max_value=120))

    @app.get('/app/workspaces/{workspace_id}/agents')
    async def agents(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not offline_available():
            if gemini_chat_enabled():
                return redirect(workspace_path(workspace_id, 'gemini-agents'))
            return offline_notice(request, 'Agent Studio', row)
        workspace = str(workspace_id)
        path = workspace_path(workspace, 'agents')
        definitions = rows(await command(session, '/v1/agents', workspace, 'agents'), 50)
        content = '<p>Bounded synthetic agents only.</p>' + action(request, path + '/save', agent_fields({}), 'Create agent')
        content += listing([link(path + '/' + bound(agent, workspace)['id'], agent.get('title', 'Agent')) for agent in definitions])
        return ui(request, 'Agent Studio', content, row=row)

    @app.post('/app/workspaces/{workspace_id}/agents/save')
    async def save_agent(request: Request, workspace_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'version', 'title', 'instructions', 'model', 'steps', 'units', 'seconds')
        session, _ = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), uid(values['id'])
        version = integer(values['version'], 0, 19)
        result = bound(await command(session, '/v1/agents', workspace, 'save', id=identifier, expected_version=version,
                      title=text(values['title'], 120), instructions=text(values['instructions'], 2000), model=choice(values['model'], MODELS),
                      step_limit=integer(values['steps'], 1, 25), unit_limit=integer(values['units'], 1024, 65536), timeout_seconds=integer(values['seconds'], 10, 120)), workspace, identifier)
        if result.get('version') != version + 1:
            bad_core()
        return redirect(workspace_path(workspace, 'agents/' + identifier))

    @app.get('/app/workspaces/{workspace_id}/agents/{agent_id}')
    async def agent(request: Request, workspace_id: UUID, agent_id: UUID):
        require_offline()
        session, row = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(agent_id)
        definitions = rows(await command(session, '/v1/agents', workspace, 'agents'), 50)
        selected = next((item for item in definitions if bound(item, workspace)['id'] == identifier), None)
        if selected is None:
            raise HTTPException(404, 'Agent not found')
        path = workspace_path(workspace, 'agents')
        runs = rows(await command(session, '/v1/agents', workspace, 'runs', agent_id=identifier), 20)
        if any(item.get('agent_id') != identifier for item in runs):
            bad_core()
        content = '<p>Version ' + e(selected.get('version')) + '</p>'
        if type(selected.get('version')) is int and 1 <= selected['version'] < 20:
            content += action(request, path + '/save', agent_fields(selected), 'Save new version')
        inputs = hidden('id', str(uuid4())) + hidden('version', str(selected.get('version'))) + area('Task prompt', 'prompt', 4000)
        content += action(request, path + '/' + identifier + '/run', inputs, 'Run synthetic agent')
        content += listing([link(workspace_path(workspace, 'agent-runs/' + bound(run, workspace)['id']), run.get('state', 'Run')) for run in runs])
        return ui(request, str(selected.get('title', 'Agent')), content, row=row)

    @app.post('/app/workspaces/{workspace_id}/agents/{agent_id}/run')
    async def agent_submit(request: Request, workspace_id: UUID, agent_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'id', 'version', 'prompt')
        session, _ = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), uid(values['id'])
        result = bound(await command(session, '/v1/agents', workspace, 'submit', id=identifier, agent_id=str(agent_id), agent_version=integer(values['version'], 1, 20), prompt=text(values['prompt'], 4000)), workspace, identifier)
        if result.get('agent_id') != str(agent_id):
            bad_core()
        return redirect(workspace_path(workspace, 'agent-runs/' + identifier))

    @app.get('/app/workspaces/{workspace_id}/agent-runs/{run_id}')
    async def agent_run(request: Request, workspace_id: UUID, run_id: UUID):
        require_offline()
        session, row = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(run_id)
        run = bound(await command(session, '/v1/agents', workspace, 'read', id=identifier), workspace, identifier)
        if run.get('state') not in STATES:
            bad_core()
        content = '<p role="status">State: ' + e(run['state']) + '</p><h2>Task</h2><pre>' + e(run.get('prompt', '')) + '</pre>'
        for step in rows(run.get('steps'), 3):
            content += '<h2>' + e(step.get('action')) + '</h2><pre>' + e(step.get('text', '')) + '</pre>'
        if run.get('result'):
            result = record(run['result'])
            content += '<h2>Result</h2><pre>' + e(result.get('text', '')) + '</pre><p>Synthetic units: ' + e(result.get('total_units')) + '</p>'
        if run.get('error_code'):
            content += '<p role="alert">' + e(run['error_code']) + '</p>'
        path = workspace_path(workspace, 'agent-runs/' + identifier)
        if run['state'] not in TERMINAL:
            content += panel(path)
            content += link(path, 'Refresh durable result') + action(request, path + '/cancel', confirm('Cancel this agent run'), 'Cancel run')
        content += '<p>' + link(workspace_path(workspace, 'agents/' + uid(run.get('agent_id'), upstream=True)), 'Back to agent') + '</p>'
        return ui(request, 'Agent run', content, row=row)

    @app.post('/app/workspaces/{workspace_id}/agent-runs/{run_id}/cancel')
    async def cancel_agent(request: Request, workspace_id: UUID, run_id: UUID):
        require_offline()
        values = await read_form(request)
        exact(values, 'confirm')
        if values['confirm'] != 'yes':
            invalid()
        session, _ = await access(request, workspace_id)
        result = record(await command(session, '/v1/agents', str(workspace_id), 'cancel', id=str(run_id)))
        if result.get('status') not in {'CANCEL_REQUESTED', 'CANCELLED', 'SUCCEEDED', 'FAILED', 'RECONCILIATION_REQUIRED'}:
            bad_core()
        return redirect(workspace_path(workspace_id, 'agent-runs/' + str(run_id)))

    @app.get('/app/workspaces/{workspace_id}/knowledge')
    async def knowledge(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not knowledge_available():
            return offline_notice(request, 'Knowledge and memory', row)
        workspace = str(workspace_id)
        path = workspace_path(workspace, 'knowledge')
        documents = rows(await command(session, '/v1/knowledge', workspace, 'documents'))
        ingests = rows(await command(session, '/v1/knowledge', workspace, 'ingests'))
        memories = rows(await command(session, '/v1/knowledge', workspace, 'memories'))
        content = ('<p>Disposable synthetic storage and search only. Do not submit sensitive data to a test environment.</p>' if offline_available() else '<p>Semantic vectors are generated by the configured local model. Workspace visibility and retention policies apply.</p>') + '<h2>Ingest text or Markdown</h2>'
        content += action(request, path + '/ingest', hidden('id', str(uuid4())) + input_box('Title', 'title', limit=160) + select('Visibility', 'visibility', ('private', 'workspace')) + select('Media type', 'media_type', ('text/plain', 'text/markdown')) + area('Document content', 'content', 32768), 'Queue document')
        content += '<h2>Documents</h2>' + listing([e(doc.get('title')) + ' · ' + e(doc.get('visibility')) + action(request, path + '/forget_document', hidden('id', uid(doc.get('id'), upstream=True)) + confirm('Forget document'), 'Forget document') for doc in documents])
        if not offline_available():
            content += '<h2>Reindex existing document</h2><p>Re-embed your own unexpired document using the configured local model.</p>'
            content += action(request, path + '/reindex', hidden('id', str(uuid4())) + input_box('Document ID', 'document_id', limit=36), 'Queue reindex')
            content += listing([e(doc.get('title')) + ' · ' + e(uid(doc.get('id'), upstream=True)) for doc in documents])
        content += '<h2>Ingestion jobs</h2>' + listing([e(job.get('document_id')) + ' · ' + e(job.get('state')) for job in ingests])
        content += '<h2>Search</h2>' + action(request, path + '/search', input_box('Search query', 'query', limit=256) + select('Search method', 'method', ('text', 'vector')), 'Search knowledge')
        content += '<h2>Remember preference</h2>' + action(request, path + '/remember', area('Preference', 'content', 1024) + select('Visibility', 'visibility', ('private', 'workspace')) + input_box('Retention days', 'days', 7, kind='number', min_value=1, max_value=90), 'Save memory')
        content += '<h2>Memories</h2>' + listing([e(memory.get('content')) + ' · ' + e(memory.get('visibility')) + action(request, path + '/forget_memory', hidden('id', uid(memory.get('id'), upstream=True)) + confirm('Forget memory'), 'Forget memory') for memory in memories])
        if enabled('THINKFRAME_APPROVALS_ENABLED') and row['workspaces']['kind']=='organization':
            content += '<p>'+link(workspace_path(workspace,'approvals'),'Review or request private document sharing')+'</p>'
        return ui(request, 'Knowledge and memory', content, row=row)

    @app.post('/app/workspaces/{workspace_id}/knowledge/{operation}')
    async def knowledge_action(request: Request, workspace_id: UUID, operation: str):
        if not knowledge_available():
            raise HTTPException(404, 'Knowledge is disabled')
        if operation not in ('ingest', 'reindex', 'search', 'remember', 'forget_document', 'forget_memory'):
            invalid()
        values = await read_form(request, max_bytes=100 * 1024 if operation == 'ingest' else 16 * 1024)
        session, row = await access(request, workspace_id)
        workspace = str(workspace_id)
        path = workspace_path(workspace, 'knowledge')
        if operation == 'ingest':
            exact(values, 'id', 'title', 'visibility', 'media_type', 'content')
            data = record(await command(session, '/v1/knowledge', workspace, operation, id=uid(values['id']), title=text(values['title'], 160), visibility=choice(values['visibility'], ('private', 'workspace')), media_type=choice(values['media_type'], ('text/plain', 'text/markdown')), content=text(values['content'], 32768)))
            if data.get('id') != values['id']:
                bad_core()
        elif operation == 'reindex':
            if offline_available():
                invalid()
            exact(values, 'id', 'document_id')
            identifier, document_id = uid(values['id']), uid(values['document_id'])
            data = record(await command(session, '/v1/knowledge', workspace, operation, id=identifier, document_id=document_id))
            if data.get('id') != identifier or data.get('document_id') != document_id:
                bad_core()
        elif operation == 'search':
            exact(values, 'query', 'method')
            results = rows(await command(session, '/v1/knowledge', workspace, operation, query=text(values['query'], 256), method=choice(values['method'], ('text', 'vector'))), 20)
            content = listing(['<pre>' + e(result.get('content')) + '</pre><p>Document: ' + e(result.get('document_id')) + ' · Revision: ' + e(result.get('revision')) + ' · Chunk: ' + e(result.get('ordinal')) + '</p>' for result in results])
            return ui(request, 'Knowledge search results', content + link(path, 'Back to knowledge'), row=row)
        elif operation == 'remember':
            exact(values, 'content', 'visibility', 'days')
            uid(await command(session, '/v1/knowledge', workspace, operation, content=text(values['content'], 1024), visibility=choice(values['visibility'], ('private', 'workspace')), retention_days=integer(values['days'], 1, 90)), upstream=True)
        else:
            exact(values, 'id', 'confirm')
            if values['confirm'] != 'yes':
                invalid()
            if await command(session, '/v1/knowledge', workspace, operation, id=uid(values['id'])) is not True:
                raise HTTPException(409, 'Record was not removed. Reload before retrying.')
        return redirect(path)

    @app.get('/app/workspaces/{workspace_id}/ai-settings')
    async def gemini(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not enabled('PYTHON_GEMINI_BYOK_ENABLED'):
            return ui(request, 'Gemini connection', '<p role="status">Credential management is not configured. Inference remains disabled.</p>', row=row)
        status = gemini_status(await invoke(session, 'GET', f'/v1/workspaces/{workspace_id}/gemini-connection'))
        content = '<p>One configured Gemini model. Inference remains disabled until independently verified free eligibility and runtime acceptance.</p><p>Connection: ' + e(status['state'].replace('_', ' ')) + '</p><p>Model: ' + e(status['model_id'] or 'Not configured') + '</p>'
        path = workspace_path(workspace_id, 'ai-settings')
        if row['role'] == 'owner':
            revision = hidden('revision', str(status['revision']))
            content += action(request, path + '/save', revision + '<label>Your Gemini API key<input type="password" name="api_key" autocomplete="off" minlength="16" maxlength="4096" required></label>', 'Save or replace key')
            if status['state'] != 'disconnected':
                content += action(request, path + '/disconnect', revision + confirm('Disconnect this Gemini key'), 'Disconnect key')
        return ui(request, 'Gemini connection', content, row=row)

    @app.post('/app/workspaces/{workspace_id}/ai-settings/{operation}')
    async def gemini_mutation(request: Request, workspace_id: UUID, operation: str):
        if not enabled('PYTHON_GEMINI_BYOK_ENABLED'):
            raise HTTPException(404, 'Credential management disabled')
        values = await read_form(request)
        session, row = await access(request, workspace_id)
        if row['role'] != 'owner':
            raise HTTPException(403, 'Workspace owner required')
        revision = integer(values.get('revision', ''), 0, 2147483647)
        payload = {'revision': revision}
        if operation == 'save':
            exact(values, 'revision', 'api_key')
            key = values['api_key']
            if not re.fullmatch(r'[!-~]{16,4096}', key):
                invalid()
            payload['api_key'] = key
            method = 'PUT'
        elif operation == 'disconnect':
            exact(values, 'revision', 'confirm')
            if values['confirm'] != 'yes':
                invalid()
            method = 'DELETE'
        else:
            invalid()
        status = gemini_status(await invoke(session, method, f'/v1/workspaces/{workspace_id}/gemini-connection', payload))
        if operation == 'save' and (status['revision'] != revision + 1 or status['state'] != 'pending_verification'):
            bad_core()
        if operation == 'disconnect' and status['state'] != 'disconnected':
            bad_core()
        return redirect(workspace_path(workspace_id, 'ai-settings'))

    def catalog_enabled():
        return not enabled('PYTHON_GEMINI_BYOK_ENABLED') and enabled('PYTHON_MODEL_HUB_ENABLED')

    def model_identifier(value):
        if not isinstance(value, str) or not re.fullmatch(r'[A-Za-z0-9._:/-]{1,200}', value) or '://' in value:
            invalid()
        return value

    @app.get('/app/models')
    async def models(request: Request):
        session = await auth.current(request)
        if not catalog_enabled():
            return ui(request, 'Models', '<p>Google Gemini is the single configured hosted provider. No live inference is enabled.</p>' + link('/app/ai-settings', 'Manage Gemini connection'))
        values = dict(request.query_params)
        if len(values) != len(request.query_params.multi_items()) or set(values) - {'provider', 'search', 'offset', 'candidates_only', 'input_modality', 'output_modality'}:
            invalid()
        provider = choice(values.get('provider', 'gemini'), PROVIDERS)
        search = values.get('search', '')
        if len(search) > 160:
            invalid()
        offset = integer(values.get('offset', '0'), 0, 2000)
        candidates = choice(values.get('candidates_only', 'true'), ('true', 'false'))
        params = {'provider': provider, 'search': search, 'offset': offset, 'limit': 25, 'candidates_only': candidates}
        for key in ('input_modality', 'output_modality'):
            if values.get(key) not in ('any', None):
                params[key] = choice(values[key], MODALITIES)
        result = record(await invoke(session, 'GET', query('/v1/models', **params)))
        if result.get('provider') != provider or result.get('offset') != offset or result.get('limit') != 25 or result.get('inferenceEnabled') is not False:
            bad_core()
        # Search controls submit GET only. No secret values or inference paths.
        controls = select('Provider', 'provider', PROVIDERS, provider) + '<label>Search models<input name="search" maxlength="160" value="' + e(search) + '"></label>' + select('Free candidates only', 'candidates_only', ('true', 'false'), candidates)
        controls += select('Input capability', 'input_modality', ('any', *MODALITIES), values.get('input_modality', 'any')) + select('Output capability', 'output_modality', ('any', *MODALITIES), values.get('output_modality', 'any'))
        content = '<p>Legacy read-only catalog. Zero price is not verification; inference is disabled.</p><form class="web-form" method="get" action="/app/models">' + controls + '<button class="button primary">Search catalog</button></form>'
        entries = []
        for item in rows(result.get('models'), 25):
            if item.get('providerId') != provider:
                bad_core()
            identifier = model_identifier(item.get('providerModelId'))
            entries.append(link(query('/app/models/detail', provider=provider, model_id=identifier), item.get('displayName', identifier)) + ' · ' + e(item.get('accessClass', 'unknown')) + ' · Execution disabled')
        content += listing(entries)
        pagination = {key: value for key, value in params.items() if key not in ('limit', 'offset')}
        if offset:
            content += link(query('/app/models', **pagination, offset=max(0, offset-25)), 'Previous') + ' '
        if type(result.get('nextOffset')) is int and offset < result['nextOffset'] <= 2000:
            content += link(query('/app/models', **pagination, offset=result['nextOffset']), 'Next')
        if enabled('PYTHON_MODEL_HUB_PREFERENCES_ENABLED'):
            prefs = record(await invoke(session, 'GET', '/v1/models/preferences'))
            for key, label, maximum in (('favorites', 'Favorites', 100), ('recent', 'Recent', 50)):
                content += '<h2>' + label + '</h2>' + listing([link(query('/app/models/detail', provider=choice(item.get('providerId'), PROVIDERS), model_id=model_identifier(item.get('modelId'))), item.get('modelId')) for item in rows(prefs.get(key), maximum)])
        return ui(request, 'Model Hub', content)

    @app.get('/app/models/detail')
    async def model_detail(request: Request, provider: str, model_id: str):
        if not catalog_enabled():
            raise HTTPException(404, 'Catalog disabled')
        session = await auth.current(request)
        provider, model_id = choice(provider, PROVIDERS), model_identifier(model_id)
        result = record(await invoke(session, 'GET', query('/v1/models/detail', provider=provider, model_id=model_id)))
        item = record(result.get('metadata'))
        if result.get('executable') is not False or item.get('providerId') != provider or item.get('providerModelId') != model_id:
            bad_core()
        content = '<p>Identifier: ' + e(model_id) + '</p><p>Access: ' + e(item.get('accessClass', 'unknown')) + '</p><p>Execution is disabled.</p>'
        if enabled('PYTHON_MODEL_HUB_PREFERENCES_ENABLED'):
            prefs = record(await invoke(session, 'GET', '/v1/models/preferences'))
            favorite = any(x.get('providerId') == provider and x.get('modelId') == model_id for x in rows(prefs.get('favorites'), 100))
            inputs = hidden('provider', provider) + hidden('model_id', model_id)
            content += action(request, '/app/models/preference', inputs + hidden('operation', 'unfavorite' if favorite else 'favorite'), 'Remove favorite' if favorite else 'Save favorite')
            content += action(request, '/app/models/preference', inputs + hidden('operation', 'view'), 'Save to recent models')
        return ui(request, str(item.get('displayName', model_id)), content + link('/app/models', 'Back to catalog'))

    @app.post('/app/models/preference')
    async def model_preference(request: Request):
        if not catalog_enabled() or not enabled('PYTHON_MODEL_HUB_PREFERENCES_ENABLED'):
            raise HTTPException(404, 'Preferences disabled')
        values = await read_form(request)
        exact(values, 'provider', 'model_id', 'operation')
        session = await auth.current(request)
        provider, model_id = choice(values['provider'], PROVIDERS), model_identifier(values['model_id'])
        operation = choice(values['operation'], ('favorite', 'unfavorite', 'view'))
        payload = {'providerId': provider, 'modelId': model_id, 'action': 'view' if operation == 'view' else 'favorite'}
        if operation != 'view':
            payload['favorite'] = operation == 'favorite'
        result = record(await invoke(session, 'POST', '/v1/models/preferences', payload))
        key = 'recent' if operation == 'view' else 'favorites'
        present = any(item.get('providerId') == provider and item.get('modelId') == model_id for item in rows(result.get(key)))
        if present != (operation != 'unfavorite'):
            bad_core()
        return redirect(query('/app/models/detail', provider=provider, model_id=model_id))

    @app.get('/app/workspaces/{workspace_id}/activity')
    async def activity(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id, admin=True)
        if not enabled('PYTHON_ACTIVITY_READS_ENABLED'):
            return ui(request, 'Workspace activity', '<p>Activity reads are not enabled.</p>', row=row)
        params = {'limit': 25}
        stamp, identifier = request.query_params.get('before_created_at'), request.query_params.get('before_id')
        if (stamp is None) != (identifier is None):
            invalid()
        if stamp is not None:
            if len(stamp) > 40:
                invalid()
            params.update(before_created_at=stamp, before_id=uid(identifier))
        result = record(await invoke(session, 'GET', query(f'/v1/workspaces/{workspace_id}/activity', **params)))
        events = rows(result.get('events'), 25)
        if any(event.get('workspace_id') != str(workspace_id) for event in events):
            bad_core()
        content = listing([e(event.get('created_at')) + ' · ' + e(event.get('event_type')) for event in events])
        if result.get('next_cursor'):
            cursor = record(result['next_cursor'])
            content += link(query(workspace_path(workspace_id, 'activity'), before_created_at=cursor.get('created_at'), before_id=uid(cursor.get('id'), upstream=True)), 'Older events')
        return ui(request, 'Workspace activity', content, row=row)

    @app.get('/app/workspaces/{workspace_id}/usage')
    async def usage(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id, admin=True)
        if not enabled('PYTHON_USAGE_READS_ENABLED'):
            return ui(request, 'Workspace usage', '<p>Usage reads are not enabled.</p>', row=row)
        now = datetime.now(UTC).replace(microsecond=0)
        params = {'from_reserved_at': (now - timedelta(days=7)).isoformat(), 'to_reserved_at': now.isoformat(), 'limit': 25}
        result = record(await invoke(session, 'GET', query(f'/v1/workspaces/{workspace_id}/usage', **params)))
        if result.get('workspace_id') != str(workspace_id):
            bad_core()
        counts = record(result.get('counts'))
        content = '<p>Last 7 days. A reservation does not prove inference. Quota limit unavailable.</p><h2>Reservations</h2>' + listing([e(key) + ': ' + e(value) for key, value in counts.items()])
        content += '<h2>Settled usage</h2>'
        if result.get('settled_usage') is None:
            content += '<p>No settled usage.</p>'
        else:
            settled = record(result['settled_usage'])
            content += '<p>Reported total tokens: ' + e(settled.get('total_tokens')) + '</p>'
        content += '<h2>Recent accounting records</h2>' + listing([e(item.get('reserved_at')) + ' · ' + e(item.get('execution_state')) for item in rows(result.get('history'), 25)])
        return ui(request, 'Workspace usage', content, row=row)

    # Pure, deterministic workflow actions; arbitrary code and external tools
    # are not accepted by this UI or the underlying registry.
    def workflows_enabled():
        return enabled('THINKFRAME_WORKFLOWS_ENABLED') and enabled('THINKFRAME_RUST_TOOLS_ENABLED')

    async def workflow_read(session, workspace, identifier):
        result = bound(await invoke(session, 'POST', '/v1/workflows',
            {'operation':'read','workspace_id':workspace,'id':identifier}), workspace, identifier)
        if result.get('kind') != 'workflow_run' or result.get('resource_id') != identifier or result.get('state') not in STATES:
            bad_core()
        return result

    @app.get('/app/workspaces/{workspace_id}/workflows')
    async def workflows(request: Request, workspace_id: UUID):
        session, row = await access(request, workspace_id)
        if not workflows_enabled():
            return ui(request, 'Workflows', '<p role="status">Local workflow execution is disabled.</p>', row=row)
        workspace = str(workspace_id)
        path = workspace_path(workspace, 'workflows')
        history = rows(await invoke(session, 'POST', '/v1/workflows',
            {'operation':'list','workspace_id':workspace}, array=True),10)
        links = []
        for job in history:
            job = bound(job, workspace)
            if job.get('kind') != 'workflow_run' or job.get('state') not in STATES:
                bad_core()
            links.append(link(path + '/' + job['id'], job['id']) + ' · ' + e(job['state']))
        content = '<p>Compose up to eight pure tool nodes. No external actions, code execution or hosted model calls.</p>'
        if row['role'] != 'viewer':
            example = json.dumps([{'id':'stats','tool':'text_stats','input':'Example text'},{'id':'hash','tool':'sha256','from_node':'stats'}], indent=2)
            content += action(request, path, hidden('id', str(uuid4())) + area('Workflow JSON (ordered nodes)', 'plan', 16000, example), 'Queue workflow')
        if schedules_enabled():
            content += '<p>'+link(workspace_path(workspace,'workflow-schedules'),'Manage schedules and authenticated triggers')+'</p>'
        return ui(request, 'Workflows', content + '<h2>Recent runs</h2>' + listing(links), row=row)

    @app.post('/app/workspaces/{workspace_id}/workflows')
    async def workflow_submit(request: Request, workspace_id: UUID):
        if not workflows_enabled():
            raise HTTPException(404, 'Workflows disabled')
        values = await read_form(request, max_bytes=80*1024)
        exact(values, 'id', 'plan')
        session, row = await access(request, workspace_id)
        if row['role'] == 'viewer':
            raise HTTPException(403, 'Workflow execution not permitted')
        try:
            plan = json.loads(text(values['plan'], 16000))
        except (ValueError, RecursionError):
            invalid()
        if not isinstance(plan,list) or not 1<=len(plan)<=8:
            invalid()
        workspace, identifier = str(workspace_id), uid(values['id'])
        result = bound(await invoke(session,'POST','/v1/workflows',
            {'operation':'submit','workspace_id':workspace,'id':identifier,'plan':plan}),workspace,identifier)
        if result.get('kind') != 'workflow_run' or result.get('resource_id') != identifier:
            bad_core()
        return redirect(workspace_path(workspace,'workflows/'+identifier))

    @app.get('/app/workspaces/{workspace_id}/workflows/{run_id}')
    async def workflow_detail(request: Request, workspace_id: UUID, run_id: UUID):
        if not workflows_enabled():
            raise HTTPException(404, 'Workflows disabled')
        session, row = await access(request, workspace_id)
        workspace, identifier = str(workspace_id), str(run_id)
        run = await workflow_read(session,workspace,identifier)
        path = workspace_path(workspace,'workflows/'+identifier)
        content = '<p role="status">State: ' + e(run['state']) + '</p>'
        if run.get('result') is not None:
            content += '<h2>Node output</h2><pre>' + e(json.dumps(record(run['result']),indent=2,ensure_ascii=False)) + '</pre>'
        if run.get('error_code'):
            content += '<p role="alert">' + e(run['error_code']) + '</p>'
        if run['state'] not in TERMINAL:
            content += panel(path) + action(request,path+'/cancel',confirm('Cancel this run'),'Cancel run')
        return ui(request,'Workflow run',content+link(workspace_path(workspace,'workflows'),'Back to workflows'),row=row)

    @app.get('/app/workspaces/{workspace_id}/workflows/{run_id}/events')
    async def workflow_events(request: Request, workspace_id: UUID, run_id: UUID):
        async def load():
            if not workflows_enabled():
                raise HTTPException(404, 'Workflows disabled')
            session,_ = await access(request, workspace_id)
            return await workflow_read(session, str(workspace_id), str(run_id))
        return await streams.response(request, load, kind="workflow")

    @app.post('/app/workspaces/{workspace_id}/workflows/{run_id}/cancel')
    async def workflow_cancel(request: Request, workspace_id: UUID, run_id: UUID):
        if not workflows_enabled():
            raise HTTPException(404, 'Workflows disabled')
        values = await read_form(request)
        exact(values,'confirm')
        if values['confirm'] != 'yes':
            invalid()
        session,_ = await access(request,workspace_id)
        workspace, identifier = str(workspace_id), str(run_id)
        await workflow_read(session,workspace,identifier)
        result = record(await invoke(session,'POST','/v1/workflows',
            {'operation':'cancel','workspace_id':workspace,'id':identifier}))
        if result.get('status') not in {'CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED'}:
            bad_core()
        return redirect(workspace_path(workspace,'workflows/'+identifier))

    def schedules_enabled():
        return workflows_enabled() and enabled('THINKFRAME_WORKFLOW_SCHEDULES_ENABLED')

    def schedule_bound(value, workspace, actor, identifier=None):
        item = bound(value, workspace, identifier)
        if (item.get('actor_id') != actor or item.get('trigger_kind') not in {'interval','webhook'}
                or item.get('state') not in {'active','paused','finished','revoked','expired'}
                or type(item.get('revision')) is not int or not 1 <= item['revision'] <= 2147483647
                or type(item.get('max_runs')) is not int or not 1 <= item['max_runs'] <= 100
                or type(item.get('runs_created')) is not int or not 0 <= item['runs_created'] <= item['max_runs']):
            bad_core()
        return item

    @app.get('/app/workspaces/{workspace_id}/workflow-schedules')
    async def workflow_schedules(request: Request, workspace_id: UUID):
        if not schedules_enabled():
            raise HTTPException(404,'Workflow schedules disabled')
        session,row = await access(request,workspace_id)
        workspace,actor = str(workspace_id),str(session.user_id)
        path = workspace_path(workspace,'workflow-schedules')
        history = rows(await invoke(session,'POST','/v1/workflow-schedules',
            {'operation':'list','workspace_id':workspace},array=True),20)
        content = '<p>Only local pure tools. Schedules expire after seven days; pause stops future dispatch, not existing runs. Authenticated triggers require the schedule owner and an event identifier.</p>'
        if row['role'] != 'viewer':
            example = json.dumps([{'id':'stats','tool':'text_stats','input':'Example text'}],indent=2)
            content += action(request,path,hidden('id',str(uuid4()))+input_box('Title','title')
                +area('Ordered workflow JSON','plan',16000,example)+select('Trigger kind','trigger_kind',('interval','webhook'))
                +input_box('Interval minutes (ignored for webhook)','interval_minutes',60,kind='number',min_value=15,max_value=1440)
                +input_box('Maximum runs','max_runs',10,kind='number',min_value=1,max_value=100)
                +confirm('Authorize this bounded workflow until it expires'),'Create schedule')
        for raw in history:
            item=schedule_bound(raw,workspace,actor)
            content += '<section><h2>'+e(item['title'])+'</h2><p>'+e(item['state'])+' · '+e(item['trigger_kind'])+' · '+e(item['runs_created'])+'/'+e(item['max_runs'])+' runs</p>'
            content += '<p>Next: '+e(item.get('next_at') or 'Not scheduled')+' · Expires: '+e(item['expires_at'])+'</p>'
            content += '<p>Last outcome: '+e(item.get('last_outcome') or 'None')+'</p>'
            if item.get('last_job_id'):
                content += link(workspace_path(workspace,'workflows/'+uid(item['last_job_id'],upstream=True)),'Open last run')
            content += '<details><summary>Immutable plan</summary><pre>'+e(json.dumps(rows(item['plan'],8),indent=2,ensure_ascii=False))+'</pre></details>'
            if row['role'] != 'viewer' and item['state'] in {'active','paused'}:
                for op in (('pause','revoke') if item['state']=='active' else ('resume','revoke')):
                    content += action(request,path+'/'+item['id']+'/'+op,hidden('revision',str(item['revision']))+confirm(op.capitalize()+' future dispatch'),op.capitalize())
                if item['state']=='active' and item['trigger_kind']=='webhook':
                    content += action(request,path+'/'+item['id']+'/trigger',hidden('event_id',str(uuid4()))+confirm('Dispatch this event once'),'Trigger now')
            content += '</section>'
        if not history:
            content += '<p>No schedules yet.</p>'
        return ui(request,'Workflow schedules',content+link(workspace_path(workspace,'workflows'),'Back to workflows'),row=row)

    @app.post('/app/workspaces/{workspace_id}/workflow-schedules')
    async def workflow_schedule_create(request: Request,workspace_id: UUID):
        if not schedules_enabled():
            raise HTTPException(404,'Workflow schedules disabled')
        values=await read_form(request,max_bytes=80*1024)
        exact(values,'id','title','plan','trigger_kind','interval_minutes','max_runs','confirm')
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Schedule creation not permitted')
        if values['confirm']!='yes':
            invalid()
        try:
            plan=json.loads(text(values['plan'],16000))
        except (ValueError,RecursionError):
            invalid()
        if not isinstance(plan,list) or not 1<=len(plan)<=8:
            invalid()
        workspace,identifier=str(workspace_id),uid(values['id'])
        kind=choice(values['trigger_kind'],('interval','webhook'))
        payload={'operation':'create','workspace_id':workspace,'id':identifier,
                 'title':text(values['title'],120),'plan':plan,'trigger_kind':kind,
                 'interval_minutes':integer(values['interval_minutes'],15,1440) if kind=='interval' else None,
                 'max_runs':integer(values['max_runs'],1,100),'consent':True}
        schedule_bound(await invoke(session,'POST','/v1/workflow-schedules',payload),workspace,str(session.user_id),identifier)
        return redirect(workspace_path(workspace,'workflow-schedules'))

    @app.post('/app/workspaces/{workspace_id}/workflow-schedules/{schedule_id}/{operation}')
    async def workflow_schedule_action(request: Request,workspace_id: UUID,schedule_id: UUID,operation: str):
        if not schedules_enabled():
            raise HTTPException(404,'Workflow schedules disabled')
        choice(operation,('pause','resume','revoke','trigger'))
        values=await read_form(request)
        exact(values,'confirm','event_id' if operation=='trigger' else 'revision')
        if values['confirm']!='yes':
            invalid()
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Schedule change not permitted')
        workspace,identifier=str(workspace_id),str(schedule_id)
        payload={'operation':operation,'workspace_id':workspace,'id':identifier}
        if operation=='trigger':
            payload['event_id']=uid(values['event_id'])
            job=bound(await invoke(session,'POST','/v1/workflow-schedules',payload),workspace)
            if job.get('actor_id')!=str(session.user_id) or job.get('kind')!='workflow_run' or job.get('resource_id')!=job['id']:
                bad_core()
            return redirect(workspace_path(workspace,'workflows/'+job['id']))
        payload['revision']=integer(values['revision'],1,2147483647)
        schedule_bound(await invoke(session,'POST','/v1/workflow-schedules',payload),workspace,str(session.user_id),identifier)
        return redirect(workspace_path(workspace,'workflow-schedules'))

    def durable_local_available():
        return enabled('THINKFRAME_LOCAL_DURABLE_ENABLED') and enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED')

    async def local_run_read(session, workspace, identifier):
        data = bound(await invoke(session,'POST','/v1/local/runs',
            {'operation':'read','workspace_id':workspace,'id':identifier}),workspace,identifier)
        if (data.get('kind')!='local_chat' or data.get('resource_id')!=identifier
                or data.get('mode') not in {'chat','team'} or data.get('state') not in STATES
                or not isinstance(data.get('prompt'),str) or len(data['prompt'].encode())>4000):
            bad_core()
        return data

    def local_run_form(request, path, *, parent=None, team_only=False):
        fields=hidden('id',str(uuid4()))+hidden('parent_id',parent or '')
        fields+=hidden('mode','chat') if parent else (hidden('mode','team') if team_only else select('Execution mode','mode',('chat','team')))
        return action(request,path,fields+area('Message or team task','prompt',4000)
            +input_box('Maximum output tokens','max_tokens',256,kind='number',min_value=1,max_value=512)
            ,'Continue conversation' if parent else 'Queue local run')

    @app.get('/app/workspaces/{workspace_id}/local-runs')
    async def local_runs(request: Request, workspace_id: UUID):
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        path=workspace_path(workspace,'local-runs')
        if not durable_local_available():
            return ui(request,'Local runs','<p role="status">Durable local AI is disabled. Existing runs may be opened by ID when local storage is available.</p>'+link(workspace_path(workspace,'local-ai'),'Local AI'),row=row)
        history=rows(await invoke(session,'POST','/v1/local/runs',{'operation':'list','workspace_id':workspace},array=True),10)
        items=[]
        for entry in history:
            entry=bound(entry,workspace)
            if entry.get('kind')!='local_chat' or entry.get('state') not in STATES or entry.get('mode') not in {'chat','team'}:
                bad_core()
            items.append(link(path+'/'+entry['id'],entry['mode']+' · '+entry['state']))
        content='<p>Stored on your configured local database for up to seven days of access. A team run uses the local model in draft, review and finalization roles. No hosted model is called.</p>'
        if row['role']!='viewer':
            content+=local_run_form(request,path)
        return ui(request,'Local AI runs',content+'<h2>Recent runs</h2>'+listing(items)+link(workspace_path(workspace,'local-ai'),'Single request (not saved)'),row=row)

    @app.post('/app/workspaces/{workspace_id}/local-runs')
    async def local_run_submit(request: Request, workspace_id: UUID):
        if not durable_local_available():
            raise HTTPException(404,'Durable local inference disabled')
        values=await read_form(request,max_bytes=32*1024)
        exact(values,'id','parent_id','mode','prompt','max_tokens')
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Local execution not permitted')
        workspace,identifier=str(workspace_id),uid(values['id'])
        mode=choice(values['mode'],('chat','team'))
        parent=uid(values['parent_id']) if values['parent_id'] else None
        if mode=='team' and parent:
            invalid()
        body={'operation':'submit','workspace_id':workspace,'id':identifier,
              'mode':mode,'prompt':text(values['prompt'],2000 if mode=='team' else 4000),
              'max_output':integer(values['max_tokens'],1,512),'parent_id':parent}
        result=bound(await invoke(session,'POST','/v1/local/runs',body),workspace,identifier)
        if result.get('kind')!='local_chat' or result.get('mode')!=mode or result.get('parent_id')!=parent:
            bad_core()
        return redirect(workspace_path(workspace,'local-runs/'+identifier))

    @app.get('/app/workspaces/{workspace_id}/local-runs/{run_id}')
    async def local_run_detail(request: Request,workspace_id: UUID,run_id: UUID):
        session,row=await access(request,workspace_id)
        workspace,identifier=str(workspace_id),str(run_id)
        result=await local_run_read(session,workspace,identifier)
        path=workspace_path(workspace,'local-runs/'+identifier)
        content='<p role="status">State: '+e(result['state'])+'</p><p>Mode: '+e(result['mode'])+'</p><h2>Message</h2><pre>'+e(result['prompt'])+'</pre>'
        if result.get('result') is not None:
            data=record(result['result'])
            if data.get('model')!='thinkframe-local' or data.get('cost_status')!='local_no_provider_charge':
                bad_core()
            if not isinstance(data.get('text'),str) or len(data['text'].encode())>12000:
                bad_core()
            content+='<h2>Response</h2><pre>'+e(data['text'])+'</pre>'
            if result['mode']=='team':
                content+='<h2>Team stages</h2>'+listing([e(item.get('role'))+'<pre>'+e(item.get('text'))+'</pre>' for item in rows(data.get('steps'),3)])
            content+='<p>Total generated tokens: '+e(data.get('total_completion_tokens'))+' · No hosted provider charge</p>'
        if result.get('error_code'):
            content+='<p role="alert">'+e(result['error_code'])+'</p>'
        if result['state'] not in TERMINAL:
            content+=panel(path)+action(request,path+'/cancel',confirm('Cancel this local run'),'Cancel run')
        else:
            if result['mode']=='chat' and result['state']=='succeeded' and durable_local_available() and row['role']!='viewer':
                content+='<h2>Continue from this response</h2><p>Uses this turn as context; longer history is not automatically included.</p>'+local_run_form(request,workspace_path(workspace,'local-runs'),parent=identifier)
            content+=action(request,path+'/forget',confirm('Remove this local run and its result'),'Forget run')
        if result.get('parent_id'):
            content+='<p>'+link(workspace_path(workspace,'local-runs/'+uid(result['parent_id'],upstream=True)),'Previous turn')+'</p>'
        return ui(request,'Local AI run',content+link(workspace_path(workspace,'local-runs'),'Back to runs'),row=row)

    @app.get('/app/workspaces/{workspace_id}/local-runs/{run_id}/events')
    async def local_run_events(request: Request, workspace_id: UUID, run_id: UUID):
        async def load():
            session,_ = await access(request, workspace_id)
            return await local_run_read(session, str(workspace_id), str(run_id))
        return await streams.response(request, load, kind="local")

    @app.post('/app/workspaces/{workspace_id}/local-runs/{run_id}/{operation}')
    async def local_run_action(request: Request,workspace_id: UUID,run_id: UUID,operation: str):
        operation=choice(operation,('cancel','forget'))
        values=await read_form(request)
        exact(values,'confirm')
        if values['confirm']!='yes':
            invalid()
        session,_=await access(request,workspace_id)
        workspace,identifier=str(workspace_id),str(run_id)
        await local_run_read(session,workspace,identifier)
        result=record(await invoke(session,'POST','/v1/local/runs',{'operation':operation,'workspace_id':workspace,'id':identifier}))
        if operation=='forget':
            if result.get('removed') is not True:
                raise HTTPException(409,'Run was not removed')
            return redirect(workspace_path(workspace,'local-runs'))
        if result.get('status') not in {'CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED'}:
            bad_core()
        return redirect(workspace_path(workspace,'local-runs/'+identifier))

    # Fixed productivity tasks share the local context pipeline, never a hosted model.
    task_titles={'research':'Research','coding':'Coding','documents':'Documents','data':'Data analysis'}

    @app.get('/app/workspaces/{workspace_id}/tasks/{task}')
    async def productivity_task(request: Request,workspace_id: UUID,task: str):
        if task not in task_titles:
            raise HTTPException(404,'Task unavailable')
        _,row=await access(request,workspace_id)
        if not enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED') or row['role']=='viewer':
            return ui(request,task_titles[task],'<p>Local model or writable workspace unavailable.</p>',row=row)
        fields=area('Task or question','prompt',4000)+input_box('Maximum output tokens','max_tokens',512,kind='number',min_value=1,max_value=512)
        if task=='data':
            fields+=area('CSV with headers (up to 250 rows, 12 columns, 16 KiB)','data_csv',16384)
        elif enabled('PYTHON_SEMANTIC_KNOWLEDGE_ENABLED') and not offline_available():
            fields+='<fieldset><legend>Optional local context</legend><label><input type="checkbox" name="documents" value="yes">Retrieve visible documents</label><label><input type="checkbox" name="memories" value="yes">Use visible saved memories</label></fieldset>'
        return ui(request,task_titles[task],'<p>Local-only task; no web browsing, code execution, automatic publishing or stored chat history.</p>'+action(request,workspace_path(workspace_id,'tasks/'+task),fields,'Run local task'),row=row)

    @app.post('/app/workspaces/{workspace_id}/tasks/{task}')
    async def productivity_submit(request: Request,workspace_id: UUID,task: str):
        if task not in task_titles or not enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED'):
            raise HTTPException(404,'Task unavailable')
        values=await read_form(request,max_bytes=96*1024)
        required={'prompt','max_tokens'}|({'data_csv'} if task=='data' else set())
        if not required<=set(values) or set(values)-required-({'documents','memories'} if task!='data' else set()):
            invalid()
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        context={key for key in ('documents','memories') if key in values}
        if any(values[key]!='yes' for key in context):
            invalid()
        maximum=integer(values['max_tokens'],1,512)
        body={'operation':'direct','workspace_id':str(workspace_id),'mode':'chat','task':task,
              'prompt':text(values['prompt'],4000),
              'max_output':maximum,'use_documents':'documents' in context,'use_memories':'memories' in context}
        if task=='data':
            body['data_csv']=text(values['data_csv'],16384)
        reply=record(await invoke(session,'POST','/internal/local/command',body))
        result=record(reply.get('result'))
        if (result.get('model')!='thinkframe-local' or result.get('cost_status')!='local_no_provider_charge'
                or not isinstance(result.get('text'),str) or not 1<=len(result['text'].encode())<=32768
                or type(result.get('completion_tokens')) is not int or not 1<=result['completion_tokens']<=maximum):
            bad_core()
        content=''
        if task=='data':
            profile=record(reply.get('data_profile'))
            if type(profile.get('rows')) is not int or not 1<=profile['rows']<=250:
                bad_core()
            columns=rows(profile.get('columns'),12)
            if not columns or any(any(type(c.get(k)) is not int or c[k]<0 for k in ('missing','numeric','other'))
                    or sum(c[k] for k in ('missing','numeric','other'))!=profile['rows'] for c in columns):
                bad_core()
            content+='<h2>Computed CSV profile</h2><pre>'+e(json.dumps(profile,ensure_ascii=False,indent=2))+'</pre>'
        elif reply.get('data_profile') is not None:
            bad_core()
        refs=[]
        for ref in rows(reply.get('documents'),4):
            if 'documents' not in context or not re.fullmatch(r'[0-9a-f]{64}',str(ref.get('revision',''))) or type(ref.get('ordinal')) is not int or not 0<=ref['ordinal']<=511:
                bad_core()
            refs.append('Document '+e(uid(ref.get('document_id'),upstream=True))+' · revision '+e(ref['revision'])+' · excerpt '+e(ref['ordinal']))
        memories=reply.get('memory_ids')
        if not isinstance(memories,list) or len(memories)>2 or (memories and 'memories' not in context):
            bad_core()
        refs.extend('Memory '+e(uid(identifier,upstream=True)) for identifier in memories)
        content+='<h2>Local model response</h2><pre>'+e(result['text'])+'</pre><p>Output tokens: '+e(result['completion_tokens'])+' · No hosted provider charge</p>'
        if refs:
            content+='<h2>Retrieved references</h2>'+listing(refs)
        return ui(request,task_titles[task],content+link(workspace_path(workspace_id,'tasks/'+task),'New task'),row=row)

    @app.get('/app/workspaces/{workspace_id}/integrations')
    async def integrations_page(request: Request,workspace_id: UUID):
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        content='<p>Only explicitly supported connections. No arbitrary connector installation or paid fallback.</p><h2>Google Gemini</h2>'
        content+=link(workspace_path(workspace,'ai-settings'),'Manage Gemini connection') if enabled('PYTHON_GEMINI_BYOK_ENABLED') else '<p>Connection disabled.</p>'
        content+='<h2>Local inference</h2>'
        if enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED') and row['role']!='viewer':
            try:
                result=record(await invoke(session,'GET',query('/v1/local/status',workspace_id=workspace,fresh='true')))
                if (result.get('workspace_id')!=workspace or result.get('model')!='thinkframe-local'
                    or result.get('privacy')!='local_only' or result.get('state') not in {'disabled','ready','unavailable'}):
                    bad_core()
                content+='<p>Listener: '+e(result['state'])+'</p><p>Readiness is not proof of model generation or worker health.</p>'
            except HTTPException:
                content+='<p>Local health unavailable.</p>'
            content+=link(workspace_path(workspace,'local-ai'),'Open local AI')
        else:
            content+='<p>Local inference disabled or unavailable for this role.</p>'
        content+='<h2>Local tool workflows</h2>'
        content+=link(workspace_path(workspace,'workflows'),'Manage workflows') if workflows_enabled() else '<p>Disabled.</p>'
        content+='<h2>Document sharing approvals</h2>'
        content+=link(workspace_path(workspace,'approvals'),'Manage approvals') if enabled('THINKFRAME_APPROVALS_ENABLED') else '<p>Disabled.</p>'
        return ui(request,'Integrations',content,row=row)

    def direct_local_form(request, workspace_id, *, team_only=False):
        fields = hidden('mode','team') if team_only else select('Execution mode','mode',('chat','team'),'chat')
        fields += area('Agent task' if team_only else 'Prompt or agent task','prompt',2000 if team_only else 8000)
        fields += input_box('Maximum output tokens','max_tokens',256,kind='number',min_value=1,max_value=512)
        fields += '<p>Team mode accepts up to 2,000 UTF-8 bytes and uses the local draft, review and finalization plan. Context-assisted runs are not saved.</p>'
        if enabled('PYTHON_SEMANTIC_KNOWLEDGE_ENABLED') and not offline_available():
            fields += '<fieldset><legend>Optional local context</legend><label><input type="checkbox" name="documents" value="yes">Retrieve visible document excerpts</label><label><input type="checkbox" name="memories" value="yes">Use visible saved preferences</label><p>Selected context stays with the configured local model. It is not sent to Gemini.</p></fieldset>'
        return action(request,workspace_path(workspace_id,'local-ai'),fields,'Run local team' if team_only else 'Run local model')

    @app.get('/app/workspaces/{workspace_id}/agent-teams')
    async def agent_teams(request: Request, workspace_id: UUID):
        _,row=await access(request,workspace_id)
        content='<p>Choose an explicitly configured execution mode. Local and Gemini plans are separate; neither is an automatic fallback.</p>'
        if row['role']=='viewer':
            return ui(request,'Agent teams',content+'<p>A writable workspace is required to start a team.</p>',row=row)
        if gemini_chat_enabled():
            content+='<h2>Gemini teams</h2><p>Each draft, review and finalization stage requires its own consent and verified-cost prerequisite.</p>'
            content+=link(workspace_path(workspace_id,'gemini-agents'),'Open saved Gemini plans')
        if enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED'):
            content+='<h2>Local teams</h2><p>Run a bounded team on the local model. No hosted provider is called.</p>'
            content+=direct_local_form(request,workspace_id,team_only=True)
            if durable_local_available():
                path=workspace_path(workspace_id,'local-runs')
                content+='<h3>Save a durable team run</h3>'+local_run_form(request,path,team_only=True)
                content+='<p>'+link(path,'Open saved local runs')+'</p>'
        if offline_available():
            content+='<p>'+link(workspace_path(workspace_id,'agents'),'Open disposable agent definitions')+'</p>'
        if not (gemini_chat_enabled() or enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED') or offline_available()):
            content+='<p role="status">No team execution mode is enabled.</p>'
        return ui(request,'Agent teams',content,row=row)

    @app.get('/app/workspaces/{workspace_id}/local-ai')
    async def local_ai(request: Request, workspace_id: UUID):
        _, row = await access(request, workspace_id)
        content = '<p role="status">Local inference is not enabled.</p>'
        if enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED'):
            content = '<p>Uses the configured local model only. Nothing is sent to a hosted provider by this operation.</p>'
            if row['role'] != 'viewer':
                content += direct_local_form(request,workspace_id)
                if invoke_local_stream is not None and not offline_available():
                    path=workspace_path(workspace_id,'local-ai/stream')
                    content += '<section data-local-token-stream="'+e(str(workspace_id))+'"><h2>Live local chat</h2><p>Direct text-only generation; not saved. Cancel ends the connection, and incomplete output is discarded.</p>'
                    content += action(request,path,hidden('request_id',str(uuid4()))+area('Message','prompt',8000)+input_box('Output token limit','max_tokens',256,kind='number',min_value=1,max_value=512),'Start live response')
                    content += '<p data-local-status role="status">Ready.</p><pre data-local-output></pre><button type="button" data-local-cancel disabled>Cancel streaming</button><noscript>Live output requires JavaScript; use the ordinary local model form above instead.</noscript></section>'
        if durable_local_available():
            content += '<p>'+link(workspace_path(workspace_id,'local-runs'),'Open saved local AI and team runs')+'</p>'
        return ui(request,'Local AI',content,row=row)

    @app.post('/app/workspaces/{workspace_id}/local-ai/stream')
    async def local_ai_stream(request: Request,workspace_id: UUID):
        if invoke_local_stream is None or not enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED') or offline_available():
            raise HTTPException(404,'Local stream unavailable')
        if request.query_params:
            invalid()
        values=await read_form(request,max_bytes=32*1024)
        exact(values,'request_id','prompt','max_tokens')
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Local inference not permitted')
        return await invoke_local_stream(request,session,{'workspace_id':str(workspace_id),
            'request_id':uid(values['request_id']),'messages':[{'role':'user','content':text(values['prompt'],8000)}],
            'max_output_tokens':integer(values['max_tokens'],1,512)})

    @app.post('/app/workspaces/{workspace_id}/local-ai')
    async def local_ai_submit(request: Request, workspace_id: UUID):
        if not enabled('THINKFRAME_LOCAL_INFERENCE_ENABLED'):
            raise HTTPException(404,'Local inference disabled')
        values = await read_form(request,max_bytes=32*1024)
        if not {'prompt','max_tokens'} <= set(values) or set(values)-{'prompt','max_tokens','documents','memories','mode'}:
            invalid()
        mode=choice(values.get('mode','chat'),('chat','team'))
        context = {key for key in ('documents','memories') if key in values}
        if any(values[key] != 'yes' for key in context):
            invalid()
        if context and (not enabled('PYTHON_SEMANTIC_KNOWLEDGE_ENABLED') or offline_available()):
            raise HTTPException(404,'Semantic context disabled')
        session,row = await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Local inference not permitted')
        maximum=integer(values['max_tokens'],1,512)
        body = {'operation':'direct','workspace_id':str(workspace_id),'mode':mode,
            'prompt':text(values['prompt'],2000 if mode=='team' else 8000),'max_output':maximum,
            'use_documents':'documents' in context,'use_memories':'memories' in context}
        reply = record(await invoke(session,'POST','/internal/local/command',body))
        result = record(reply.get('result'))
        sources = ''
        if context or mode=='team':
            refs = []
            for ref in rows(reply.get('documents'),4):
                document = uid(ref.get('document_id'),upstream=True)
                revision, ordinal = ref.get('revision'), ref.get('ordinal')
                if (not isinstance(revision,str) or not re.fullmatch(r'[0-9a-f]{64}',revision)
                        or type(ordinal) is not int or not 0<=ordinal<=511 or 'documents' not in context):
                    bad_core()
                refs.append('Document '+e(document)+' · revision '+e(revision)+' · excerpt '+e(ordinal))
            memories = reply.get('memory_ids')
            if not isinstance(memories,list) or len(memories)>2 or (memories and 'memories' not in context):
                bad_core()
            refs.extend('Memory '+e(uid(identifier,upstream=True)) for identifier in memories)
            sources = '<h2>Local context references</h2>'+listing(refs)
        elif reply.get('documents') != [] or reply.get('memory_ids') != []:
            bad_core()
        if (result.get('model')!='thinkframe-local' or result.get('cost_status')!='local_no_provider_charge'
            or result.get('finish_reason') not in {'stop','length'} or not isinstance(result.get('text'),str)
            or len(result['text'].encode())>32768 or type(result.get('completion_tokens')) is not int
            or not 1<=result['completion_tokens']<=maximum):
            bad_core()
        stages=''
        if mode=='team':
            steps=rows(result.get('steps'),3)
            if [step.get('role') for step in steps]!=['draft','review','finalize']:
                bad_core()
            for step in steps:
                if not isinstance(step.get('text'),str) or len(step['text'].encode())>1800:
                    bad_core()
            if type(result.get('total_completion_tokens')) is not int or not 3<=result['total_completion_tokens']<=1024:
                bad_core()
            stages='<h2>Agent team stages</h2>'+listing([e(step['role'])+'<pre>'+e(step['text'])+'</pre>' for step in steps])
            stages+='<p>Total generated tokens: '+e(result['total_completion_tokens'])+'</p>'
        return ui(request,'Local AI response','<pre>'+e(result['text'])+'</pre><p>Output tokens: '+e(result['completion_tokens'])+' · No hosted provider charge</p>'+stages+sources+link(workspace_path(workspace_id,'local-ai'),'New local request'),row=row)

    @app.get('/app/workspaces/{workspace_id}/approvals')
    async def approval_page(request: Request,workspace_id: UUID):
        session,row=await access(request,workspace_id)
        if not enabled('THINKFRAME_APPROVALS_ENABLED'):
            return ui(request,'Approvals','<p role="status">Approvals are disabled.</p>',row=row)
        workspace=str(workspace_id)
        path=workspace_path(workspace,'approvals')
        if row['workspaces']['kind']!='organization':
            return ui(request,'Approvals','<p>Independent review requires an organization workspace.</p>',row=row)
        records=rows(await invoke(session,'POST','/v1/approvals',{'operation':'list','workspace_id':workspace},array=True),50)
        content='<p>Share an existing private document with this organization only after another active owner or administrator approves the exact content. Reviewers see document metadata and the content digest, not the private text. The requester must explicitly publish after approval.</p>'
        if row['role']!='viewer':
            content+=action(request,path+'/request',hidden('id',str(uuid4()))+input_box('Your private document ID','document_id',limit=36)+confirm('I consent to sharing this document with workspace members after approval'),'Request sharing approval')
        items=[]
        for item in records:
            item=bound(item,workspace)
            digest=item.get('content_digest')
            if item.get('action')!='share_document' or not isinstance(digest,str) or not re.fullmatch(r'[0-9a-f]{64}',digest) or item.get('state') not in {'pending','approved','rejected','revoked','executed','expired'}:
                bad_core()
            owner=uid(item.get('requester_id'),upstream=True)==str(session.user_id)
            fields=hidden('id',item['id'])+hidden('digest',digest)
            detail='<strong>'+e(item.get('title'))+'</strong> · '+e(item['state'])+'<p>Document: '+e(uid(item.get('document_id'),upstream=True))+'</p><p>Exact content digest: <code>'+e(digest)+'</code></p>'
            if item['state']=='pending' and not owner and row['role'] in {'owner','admin'}:
                detail+=action(request,path+'/approve',fields+confirm('Approve publishing this exact document content'),'Approve')
                detail+=action(request,path+'/reject',fields+confirm('Reject this request'),'Reject')
            if owner and item['state'] in {'pending','approved'}:
                detail+=action(request,path+'/revoke',fields+confirm('Revoke this request'),'Revoke')
            if owner and item['state']=='approved':
                detail+=action(request,path+'/execute',fields+confirm('Publish this approved content to workspace members'),'Publish document')
            items.append(detail)
        return ui(request,'Approvals',content+'<h2>Approval history</h2>'+listing(items),row=row)

    @app.post('/app/workspaces/{workspace_id}/approvals/{operation}')
    async def approval_action(request: Request,workspace_id: UUID,operation: str):
        if not enabled('THINKFRAME_APPROVALS_ENABLED'):
            raise HTTPException(404,'Approvals disabled')
        operation=choice(operation,('request','approve','reject','revoke','execute'))
        values=await read_form(request)
        session,row=await access(request,workspace_id)
        if row['workspaces']['kind']!='organization' or row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        exact(values,'id','confirm','document_id' if operation=='request' else 'digest')
        if values['confirm']!='yes':
            invalid()
        workspace,identifier=str(workspace_id),uid(values['id'])
        payload={'operation':operation,'workspace_id':workspace,'id':identifier}
        if operation=='request':
            payload['document_id']=uid(values['document_id'])
        else:
            if not re.fullmatch(r'[0-9a-f]{64}',values['digest']):
                invalid()
            payload['content_digest']=values['digest']
        result=bound(await invoke(session,'POST','/v1/approvals',payload),workspace,identifier)
        if result.get('action')!='share_document':
            bad_core()
        return redirect(workspace_path(workspace,'approvals'))

    def gemini_chat_enabled():
        return enabled('THINKFRAME_GEMINI_CHAT_ENABLED') and enabled('PYTHON_GEMINI_BYOK_ENABLED') and not enabled('PYTHON_OFFLINE_EXECUTION_ENABLED')

    def gemini_context_enabled():
        return gemini_chat_enabled() and enabled('THINKFRAME_GEMINI_CONTEXT_ENABLED')

    @app.get('/app/workspaces/{workspace_id}/gemini-context')
    async def gemini_context_page(request: Request,workspace_id: UUID):
        if not gemini_context_enabled():
            raise HTTPException(404,'Gemini context disabled')
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        path=workspace_path(workspace_id,'gemini-context')
        content='<p>Preview only your private documents and memories. Shared workspace content is excluded. Preview does not contact Gemini. Confirming copies the shown excerpts into a durable hosted prompt; deleting the original source will not delete that copy.</p>'
        content+=action(request,path+'/preview',hidden('id',str(uuid4()))
            +select('Execution','mode',('chat','agent'))+area('Message or task','prompt',2000)
            +'<p>Chat accepts 2,000 UTF-8 bytes; an agent draft accepts 400 bytes to leave room for context.</p>'
            +'<label>Private document search (optional)<input name="document_query" maxlength="256"></label>'
            +select('Include recent private memories','use_memories',('no','yes'))
            +input_box('Maximum output tokens','max_output',256,kind='number',min_value=1,max_value=512),'Preview exact prompt')
        return ui(request,'Gemini private context',content,row=row)

    @app.post('/app/workspaces/{workspace_id}/gemini-context/{operation}')
    async def gemini_context_action(request: Request,workspace_id: UUID,operation: str):
        if not gemini_context_enabled():
            raise HTTPException(404,'Gemini context disabled')
        operation=choice(operation,('preview','submit'))
        values=await read_form(request,max_bytes=16384)
        keys=('id','mode','prompt','document_query','use_memories','max_output')
        exact(values,*keys,*(() if operation=='preview' else ('digest','confirm')))
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        workspace,identifier=str(workspace_id),uid(values['id'])
        mode=choice(values['mode'],('chat','agent'))
        search=values['document_query'].strip()
        memories=choice(values['use_memories'],('yes','no'))=='yes'
        if len(search)>256 or not (search or memories):
            invalid()
        maximum=integer(values['max_output'],1,512)
        payload={'operation':'context_'+operation,'workspace_id':workspace,'id':identifier,
            'mode':mode,'prompt':text(values['prompt'],400 if mode=='agent' else 2000),
            'max_output':maximum,'document_query':search or None,'use_memories':memories}
        if operation=='submit':
            if values['confirm']!='yes' or not re.fullmatch(r'[0-9a-f]{64}',values['digest']):
                invalid()
            payload.update(digest=values['digest'],consent=True)
            check_gemini_run(await invoke(session,'POST','/v1/gemini/chats',payload),workspace,session,identifier)
            suffix='gemini-agents' if mode=='agent' else 'gemini-chat'
            return redirect(workspace_path(workspace,suffix+'/'+identifier))
        preview=bound(await invoke(session,'POST','/v1/gemini/chats',payload),workspace,identifier)
        if (preview.get('actor_id')!=str(session.user_id) or preview.get('mode')!=mode
                or not isinstance(preview.get('prompt'),str) or not 1<=len(preview['prompt'].encode())<=4000
                or not isinstance(preview.get('model_id'),str)
                or not re.fullmatch(r'models/[a-zA-Z0-9._-]{1,193}',preview['model_id'])
                or not isinstance(preview.get('digest'),str) or not re.fullmatch(r'[0-9a-f]{64}',preview['digest'])
                or preview.get('max_output')!=(min(maximum,256) if mode=='agent' else maximum)):
            bad_core()
        documents=rows(preview.get('documents'),4)
        memory_ids=preview.get('memory_ids')
        if (not isinstance(memory_ids,list) or len(memory_ids)>2 or (not documents and not memory_ids)
                or (not search and documents) or (not memories and memory_ids)):
            bad_core()
        for document in documents:
            uid(document.get('document_id'),upstream=True)
            if (not isinstance(document.get('revision'),str) or not re.fullmatch(r'[0-9a-f]{64}',document['revision'])
                    or type(document.get('ordinal')) is not int or not 0<=document['ordinal']<=511):
                bad_core()
        for memory in memory_ids:
            uid(memory,upstream=True)
        content='<p>No inference has been requested. Review the exact saved and outgoing provider prompt below.</p>'
        content+='<p>Model: '+e(preview['model_id'])+' · Maximum output tokens: '+e(preview['max_output'])+'</p>'
        content+='<pre>'+e(preview['prompt'])+'</pre><p>Request ID: '+e(identifier)+'</p>'
        fields=''.join(hidden(key,values[key]) for key in keys)+hidden('digest',preview['digest'])
        content+=action(request,workspace_path(workspace,'gemini-context/submit'),fields
            +confirm('I authorize sending and saving this exact private-context prompt with Gemini'),'Confirm and queue')
        content+='<p>'+link(workspace_path(workspace,'gemini-context'),'Discard preview')+'</p>'
        return ui(request,'Review Gemini context',content,row=row)

    def check_gemini_run(value, workspace, session, identifier=None):
        result=bound(value,workspace,identifier)
        if (result.get('kind')!='gemini_chat' or result.get('actor_id')!=str(session.user_id)
                or result.get('state') not in STATES
                or result.get('answer_state') not in {'not_available','accounting_pending','available'}
                or not isinstance(result.get('model_id'),str)
                or not re.fullmatch(r'models/[a-zA-Z0-9._-]{1,193}',result['model_id'])):
            bad_core()
        if result['answer_state']=='available':
            usage=record(result.get('usage'))
            if (result['state']!='succeeded' or not isinstance(result.get('answer'),str)
                    or len(result['answer'].encode())>12000 or usage.get('cost_status')!='zero_verified'
                    or any(type(usage.get(k)) is not int or usage[k]<0 for k in ('input_tokens','output_tokens','total_tokens'))
                    or usage['total_tokens']<usage['input_tokens']+usage['output_tokens']):
                bad_core()
        elif result.get('answer') is not None or result.get('usage') is not None:
            bad_core()
        return result

    async def gemini_chat_read(session,workspace,identifier):
        return check_gemini_run(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':'read','workspace_id':workspace,'id':identifier}),workspace,session,identifier)

    @app.get('/app/workspaces/{workspace_id}/gemini-chat')
    async def gemini_chat_page(request: Request,workspace_id: UUID):
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        path=workspace_path(workspace,'gemini-chat')
        if not gemini_chat_enabled():
            return ui(request,'Gemini chat','<p role="status">Hosted Gemini chat is disabled. No prompts are dispatched.</p>'
                +link(workspace_path(workspace,'ai-settings'),'Connection settings'),row=row)
        records=rows(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':'list','workspace_id':workspace},array=True),10)
        content='<p>Uses only your explicitly authorized Gemini connection and configured model. Replies are withheld until independent zero-cost evidence is recorded. No paid fallback or automatic retry.</p>'
        if row['role']!='viewer':
            content+=action(request,path,hidden('id',str(uuid4()))+area('Prompt','prompt',4000)
                +input_box('Maximum output tokens','max_output',256,kind='number',min_value=1,max_value=512)
                +confirm('Send this prompt to Google Gemini using my authorized connection'),'Submit Gemini prompt')
        items=[]
        for value in records:
            item=check_gemini_run(value,workspace,session)
            items.append(link(path+'/'+item['id'],item['state'].replace('_',' '))+' · '+e(item['answer_state'].replace('_',' ')))
        content+='<h2>Recent Gemini runs</h2>'+listing(items)+link(workspace_path(workspace,'ai-settings'),'Connection settings')
        content+='<p>'+link(workspace_path(workspace,'gemini-compare'),'Compare saved verified answers')+'</p>'
        if gemini_context_enabled() and row['role']!='viewer':
            content+='<p>'+link(workspace_path(workspace,'gemini-context'),'Preview private context for a new request')+'</p>'
        return ui(request,'Gemini chat',content,row=row)

    @app.post('/app/workspaces/{workspace_id}/gemini-chat')
    async def gemini_chat_submit(request: Request,workspace_id: UUID):
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini chat disabled')
        values=await read_form(request,max_bytes=16384)
        exact(values,'id','prompt','max_output','confirm')
        if values['confirm']!='yes':
            invalid()
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        workspace,identifier=str(workspace_id),uid(values['id'])
        payload={'operation':'submit','workspace_id':workspace,'id':identifier,
            'prompt':text(values['prompt'],4000),'max_output':integer(values['max_output'],1,512),'consent':True}
        check_gemini_run(await invoke(session,'POST','/v1/gemini/chats',payload),workspace,session,identifier)
        return redirect(workspace_path(workspace,'gemini-chat/'+identifier))

    @app.get('/app/workspaces/{workspace_id}/gemini-chat/{run_id}')
    async def gemini_chat_detail(request: Request,workspace_id: UUID,run_id: UUID):
        session,row=await access(request,workspace_id)
        workspace,identifier=str(workspace_id),str(run_id)
        result=await gemini_chat_read(session,workspace,identifier)
        path=workspace_path(workspace,'gemini-chat/'+identifier)
        content='<p role="status">Execution: '+e(result['state'].replace('_',' '))+' · Answer: '+e(result['answer_state'].replace('_',' '))+'</p>'
        content+='<p>Model: '+e(result['model_id'])+'</p><h2>Prompt</h2><pre>'+e(result['prompt'])+'</pre>'
        if result['answer_state']=='available':
            content+='<h2>Verified response</h2><pre>'+e(result['answer'])+'</pre><p>Output tokens: '+e(result['usage']['output_tokens'])+' · Independently verified zero cost</p>'
            if gemini_chat_enabled() and row['role']!='viewer':
                content+='<p>Continue this turn with bounded prior prompt and answer excerpts saved in the new request.</p>'
                content+=action(request,path+'/continue',hidden('id',str(uuid4()))+area('New message','prompt',2000)
                    +input_box('Maximum output tokens','max_output',256,kind='number',min_value=1,max_value=512)
                    +confirm('Send the new message and prior excerpts to Gemini'),'Continue conversation')
        elif result['answer_state']=='accounting_pending':
            content+='<p>The response is held privately until an independent cost receipt is recorded. Refresh this page to check release status.</p>'
        if result.get('error_code'):
            content+='<p role="alert">'+e(result['error_code'])+'</p>'
        if result['state'] not in TERMINAL or result['answer_state']=='accounting_pending':
            content+=panel(path)
        if result['state'] not in TERMINAL:
            content+=action(request,path+'/cancel',confirm('Cancel this Gemini run'),'Cancel')
        else:
            if (gemini_chat_enabled() and row['role']!='viewer'
                    and result['state'] in ('succeeded','failed','cancelled')
                    and result['answer_state']!='accounting_pending'):
                content+=action(request,path+'/regenerate',hidden('id',str(uuid4()))
                    +confirm('Submit the same prompt as a new authorized Gemini request; retain the original run'),'Regenerate')
            content+=action(request,path+'/forget',confirm('Remove this prompt and any saved answer; accounting evidence is retained'),'Forget run')
        return ui(request,'Gemini run',content+'<p>'+link(path,'Refresh status')+'</p>'+link(workspace_path(workspace,'gemini-chat'),'Back to Gemini chat'),row=row)

    @app.get('/app/workspaces/{workspace_id}/gemini-chat/{run_id}/events')
    async def gemini_chat_events(request: Request,workspace_id: UUID,run_id: UUID):
        async def load():
            session,_=await access(request,workspace_id)
            return await gemini_chat_read(session,str(workspace_id),str(run_id))
        return await streams.response(request,load,kind="gemini")

    @app.post('/app/workspaces/{workspace_id}/gemini-chat/{run_id}/{operation}')
    async def gemini_chat_action(request: Request,workspace_id: UUID,run_id: UUID,operation: str):
        operation=choice(operation,('cancel','forget','regenerate','continue'))
        values=await read_form(request)
        if operation=='continue':
            exact(values,'confirm','id','prompt','max_output')
        elif operation=='regenerate':
            exact(values,'confirm','id')
        else:
            exact(values,'confirm')
        if values['confirm']!='yes':
            invalid()
        session,row=await access(request,workspace_id)
        workspace,identifier=str(workspace_id),str(run_id)
        if operation in ('regenerate','continue'):
            if not gemini_chat_enabled():
                raise HTTPException(404,'Gemini chat disabled')
            if row['role']=='viewer':
                raise HTTPException(403,'Forbidden')
            next_id=uid(values['id'])
            payload={'operation':operation,'workspace_id':workspace,'id':next_id,'source_id':identifier,'consent':True}
            if operation=='continue':
                payload.update(prompt=text(values['prompt'],2000),max_output=integer(values['max_output'],1,512))
            result=await invoke(session,'POST','/v1/gemini/chats',payload)
            check_gemini_run(result,workspace,session,next_id)
            return redirect(workspace_path(workspace,'gemini-chat/'+next_id))
        await gemini_chat_read(session,workspace,identifier)
        result=record(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':operation,'workspace_id':workspace,'id':identifier}))
        if operation=='forget':
            if result.get('removed') is not True:
                raise HTTPException(409,'Run was not removed')
            return redirect(workspace_path(workspace,'gemini-chat'))
        if result.get('status') not in {'CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED'}:
            bad_core()
        return redirect(workspace_path(workspace,'gemini-chat/'+identifier))

    @app.get('/app/workspaces/{workspace_id}/gemini-compare')
    async def gemini_compare(request: Request, workspace_id: UUID):
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini chat disabled')
        history=rows(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':'list','workspace_id':workspace},array=True),10)
        released=[]
        for raw in history:
            entry=check_gemini_run(raw,workspace,session)
            if entry['answer_state']=='available':
                released.append(entry)
        content='<p>Compare saved answers from independently verified Gemini runs. This uses no new inference. Only the configured Gemini connection is supported.</p>'
        if len(released)<2:
            content+='<p>At least two released answers are required.</p>'
        else:
            fields=''
            for label,name,index in (('First answer','first',0),('Second answer','second',1)):
                fields+=f'<label>{label}<select name="{name}" required>'
                for i,entry in enumerate(released):
                    fields+=f'<option value="{e(entry["id"])}"{" selected" if i==index else ""}>{e(entry["prompt"][:100])} · {e(entry["model_id"])}</option>'
                fields+='</select></label>'
            content+=action(request,workspace_path(workspace,'gemini-compare'),fields,'Compare saved answers')
        return ui(request,'Gemini comparison',content+link(workspace_path(workspace,'gemini-chat'),'Back to Chat'),row=row)

    @app.post('/app/workspaces/{workspace_id}/gemini-compare')
    async def gemini_compare_read(request: Request, workspace_id: UUID):
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini chat disabled')
        values=await read_form(request)
        exact(values,'first','second')
        identifiers=[uid(values['first']),uid(values['second'])]
        if len(set(identifiers))!=2:
            invalid()
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        result=rows(await invoke(session,'POST','/v1/gemini/chats',{'operation':'compare',
            'workspace_id':workspace,'ids':identifiers},array=True),2)
        if len(result)!=2:
            bad_core()
        content='<p>Saved answers only; no new provider request.</p>'
        for identifier,raw in zip(identifiers,result):
            entry=check_gemini_run(raw,workspace,session,identifier)
            if entry['answer_state']!='available':
                bad_core()
            content+='<section><h2>'+e(entry['model_id'])+'</h2><h3>Prompt</h3><pre>'+e(entry['prompt'])+'</pre><h3>Verified answer</h3><pre>'+e(entry['answer'])+'</pre><p>Output tokens: '+e(entry['usage']['output_tokens'])+'</p></section>'
        return ui(request,'Gemini comparison',content+link(workspace_path(workspace,'gemini-compare'),'Choose other answers'),row=row)

    def check_agent_view(value, workspace, session, root_id):
        view=record(value)
        if (view.get('root_id')!=root_id or view.get('workspace_id')!=workspace
                or view.get('actor_id')!=str(session.user_id) or not isinstance(view.get('task'),str)
                or len(view['task'].encode())>1200 or view.get('next_stage') not in (None,'review','finalize')):
            bad_core()
        stages=rows(view.get('stages'),3)
        if [stage.get('role') for stage in stages]!=['draft','review','finalize']:
            bad_core()
        identifiers=[uid(stage.get('id'),upstream=True) for stage in stages]
        if identifiers[0]!=root_id or len(set(identifiers))!=3 or stages[0].get('run') is None:
            bad_core()
        for stage in stages:
            if stage.get('run') is not None:
                check_gemini_run(stage['run'],workspace,session,stage['id'])
        return view

    @app.get('/app/workspaces/{workspace_id}/gemini-agents')
    async def gemini_agents(request: Request,workspace_id: UUID):
        session,row=await access(request,workspace_id)
        workspace=str(workspace_id)
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini agents disabled')
        path=workspace_path(workspace,'gemini-agents')
        records=rows(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':'agent_list','workspace_id':workspace},array=True),10)
        content='<p>Draft, review and finalize with your authorized Gemini model. Each stage requires explicit consent and independently verified zero-cost prerequisites. No tools or automatic retries.</p>'
        if row['role']!='viewer':
            content+=action(request,path,hidden('id',str(uuid4()))+area('Agent task','task',1200)
                +input_box('Final output tokens','max_output',256,kind='number',min_value=1,max_value=512)
                +confirm('Send the task to Gemini for drafting'),'Queue draft')
        items=[]
        for raw in records:
            entry=check_gemini_run(raw,workspace,session)
            items.append(link(path+'/'+entry['id'],entry['id'][:8]+' · '+entry['state']))
        if gemini_context_enabled() and row['role']!='viewer':
            content+='<p>'+link(workspace_path(workspace,'gemini-context'),'Preview private context for an agent draft')+'</p>'
        return ui(request,'Gemini Agent Studio',content+'<h2>Recent plans</h2>'+listing(items),row=row)

    @app.post('/app/workspaces/{workspace_id}/gemini-agents')
    async def gemini_agent_start(request: Request,workspace_id: UUID):
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini agents disabled')
        values=await read_form(request,max_bytes=16384)
        exact(values,'id','task','max_output','confirm')
        if values['confirm']!='yes':
            invalid()
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        workspace,identifier=str(workspace_id),uid(values['id'])
        result=await invoke(session,'POST','/v1/gemini/chats',{'operation':'agent_start',
            'workspace_id':workspace,'id':identifier,'task':text(values['task'],1200),
            'max_output':integer(values['max_output'],1,512),'consent':True})
        check_agent_view(result,workspace,session,identifier)
        return redirect(workspace_path(workspace,'gemini-agents/'+identifier))

    @app.get('/app/workspaces/{workspace_id}/gemini-agents/{root_id}')
    async def gemini_agent_detail(request: Request,workspace_id: UUID,root_id: UUID):
        session,row=await access(request,workspace_id)
        workspace,identifier=str(workspace_id),str(root_id)
        view=check_agent_view(await invoke(session,'POST','/v1/gemini/chats',
            {'operation':'agent_read','workspace_id':workspace,'root_id':identifier}),workspace,session,identifier)
        path=workspace_path(workspace,'gemini-agents/'+identifier)
        content='<h2>Task</h2><pre>'+e(view['task'])+'</pre>'
        for stage in view['stages']:
            content+='<section><h2>'+e(stage['role'])+'</h2>'
            run=stage.get('run')
            if run is not None:
                content+='<p role="status">'+e(run['state'])+' · '+e(run['answer_state'])+'</p>'
                if run['answer_state']=='available':
                    content+='<pre>'+e(run['answer'])+'</pre>'
                content+='<p>'+link(workspace_path(workspace,'gemini-chat/'+stage['id']),'Open individual run and cancellation controls')+'</p>'
            else:
                content+='<p>No accessible stage result.</p>'
            content+='</section>'
        if view['next_stage'] and gemini_chat_enabled() and row['role']!='viewer':
            content+=action(request,path,hidden('stage',view['next_stage'])
                +confirm('Send task and bounded released-answer excerpts to Gemini and save them with the next request'),
                'Queue or recover '+view['next_stage'])
        return ui(request,'Gemini agent plan',content+'<p>'+link(path,'Refresh plan')+'</p>'+link(workspace_path(workspace,'gemini-agents'),'Back to plans'),row=row)

    @app.post('/app/workspaces/{workspace_id}/gemini-agents/{root_id}')
    async def gemini_agent_advance(request: Request,workspace_id: UUID,root_id: UUID):
        if not gemini_chat_enabled():
            raise HTTPException(404,'Gemini agents disabled')
        values=await read_form(request)
        exact(values,'confirm','stage')
        if values['confirm']!='yes':
            invalid()
        session,row=await access(request,workspace_id)
        if row['role']=='viewer':
            raise HTTPException(403,'Forbidden')
        workspace,identifier=str(workspace_id),str(root_id)
        view=await invoke(session,'POST','/v1/gemini/chats',{'operation':'agent_advance',
            'workspace_id':workspace,'root_id':identifier,'stage':choice(values['stage'],('review','finalize')),'consent':True})
        check_agent_view(view,workspace,session,identifier)
        return redirect(workspace_path(workspace,'gemini-agents/'+identifier))

    # The familiar top-level URLs resolve to an explicit workspace. Mutations
    # are always scoped by their path, never silently retargeted by another tab.
    @app.get('/app/{module}')
    async def module_entry(request: Request, module: str):
        if module not in FEATURES:
            raise HTTPException(404, "Page not found")
        session = await auth.current(request)
        memberships = await visible(session)
        if session.active_workspace not in memberships:
            await auth.select_workspace_async(session, next(iter(memberships), None))
        if session.active_workspace is None:
            return ui(request, FEATURES[module], '<p>No accessible workspace.</p>' + link('/app/workspaces', 'Manage workspaces'))
        return redirect(workspace_path(session.active_workspace, 'tasks/'+module if module in task_titles else module))


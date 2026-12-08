import { createSupabaseServerClient } from '@/server/supabase/server';
import { privateCoreOrigin } from '@/server/python-core';
import { configuredSameOrigin } from '@/server/request-origin';
import { boundedText } from '@/server/ai/python-offline';
import { localMode } from '@/server/ai/python-local';
import { relayRunEvents } from '@/server/ai/run-events';
import {
  localCommand, localRun, localHistory, localCancel, localForget,
  directResult, localResult, type LocalRun,
} from '@/lib/local-ai';

function error(status: number) {
  return Response.json(
    { error: 'Local operation was not confirmed. Refresh history before resubmitting.' },
    { status: [400,401,403,404,409,413,422,429,502,503].includes(status) ? status : 503,
      headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: Request) {
  const mode = localMode();
  if (!mode) return error(404);
  if (!configuredSameOrigin(request, process.env.NEXT_PUBLIC_APP_URL)) return error(403);
  if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json')
    return error(400);
  let command;
  try {
    command = localCommand.parse(JSON.parse(await boundedText(request, 65536)));
  } catch {
    return error(400);
  }
  if (command.operation !== 'direct' && !mode.durable) return error(404);
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: identityError } = await supabase.auth.getUser();
    if (identityError || !user?.email_confirmed_at) return error(401);
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session || session.user.id !== user.id) return error(401);

    let path = '/v1/local/runs';
    let body: object = command;
    let timeout = 15000;
    if (command.operation === 'direct') {
      const context = command.use_documents || command.use_memories;
      if (context && !mode.semantic) return error(404);
      if (!command.prompt.trim() || new TextEncoder().encode(command.prompt).length >
          (command.mode === 'team' ? 2000 : 8000)) return error(400);
      if (command.task && (command.mode !== 'chat' || new TextEncoder().encode(command.prompt).length > 4000 ||
          (command.task === 'data') !== (command.data_csv !== undefined) || (command.task === 'data' && context))) return error(400);
      if (!command.task && command.data_csv !== undefined) return error(400);
      const extended = context || command.mode === 'team' || Boolean(command.task);
      path = extended ? '/v1/local/context-chat' : '/v1/local/chat';
      timeout = extended ? 125000 : 75000;
      body = {
        workspace_id: command.workspace_id,
        messages: [{ role: 'user', content: command.prompt }],
        max_output_tokens: command.max_output,
        ...(extended ? {
          mode: command.mode, use_documents: command.use_documents,
          use_memories: command.use_memories,
          ...(command.task ? {task:command.task} : {}),
          ...(command.data_csv !== undefined ? {data_csv:command.data_csv} : {}),
        } : {}),
      };
    }
    const response = await fetch(new URL(path, privateCoreOrigin(process.env.PYTHON_CORE_URL ?? '')), {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeout)]),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return error(response.status);
    }
    if (response.status !== 200) return error(502);
    const raw: unknown = JSON.parse(await boundedText(response, 1024 * 1024));
    const bound = (row: LocalRun) =>
      row.workspace_id === command.workspace_id.toLowerCase() && row.actor_id === user.id;
    let data: unknown;
    if (command.operation === 'direct') {
      const result = path.endsWith('/context-chat') ? directResult.parse(raw) : {
        result: localResult.parse(raw), documents: [], memory_ids: [],
      };
      if ((command.task === 'data') !== ('data_profile' in result && result.data_profile !== undefined) ||
          result.result.completion_tokens > command.max_output ||
          (!command.use_documents && result.documents.length) ||
          (!command.use_memories && result.memory_ids.length) ||
          (command.mode === 'team' && (!('steps' in result.result) ||
            result.result.steps.map((step) => step.role).join(',') !== 'draft,review,finalize')))
        return error(502);
      data = result;
    } else if (command.operation === 'list') {
      const rows = localHistory.parse(raw);
      if (!rows.every(bound) || new Set(rows.map((row) => row.id)).size !== rows.length) return error(502);
      data = rows;
    } else if (command.operation === 'cancel') {
      data = localCancel.parse(raw);
    } else if (command.operation === 'forget') {
      data = localForget.parse(raw);
    } else {
      const row = localRun.parse(raw);
      if (!bound(row) || row.id !== command.id.toLowerCase()) return error(502);
      if (command.operation === 'submit' &&
          (row.mode !== command.mode || row.prompt !== command.prompt ||
           row.max_output !== command.max_output ||
           row.parent_id !== (command.parent_id?.toLowerCase() ?? null)))
        return error(502);
      data = row;
    }
    return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return error(503);
  }
}

export async function GET(request: Request) {
  if (!localMode()?.durable) return error(404);
  return relayRunEvents(request, '/v1/local/runs', (raw) => localRun.parse(raw), error);
}

import { agentRunCreateSchema } from '@ai-platform/contracts';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';

const createRunSchema = agentRunCreateSchema.omit({ conversationId: true });
const workspaceIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const runFields =
  'id,workspace_id,agent_id,created_by,idempotency_key,input,status,output,error_code,correlation_id,started_at,finished_at,created_at,updated_at';

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(request.url);
  const workspaceId = url.searchParams.get('workspaceId');
  const rawLimit = url.searchParams.get('limit');
  const limit = rawLimit === null ? 25 : Number(rawLimit);
  if (!workspaceId || !workspaceIdPattern.test(workspaceId)) {
    return NextResponse.json({ error: 'A valid workspaceId is required.' }, { status: 400 });
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: 'limit must be an integer between 1 and 100.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('agent_runs')
    .select(runFields)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: 'Could not load agent runs.' }, { status: 500 });
  }
  return NextResponse.json({ runs: data });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = createRunSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid agent run request.',
        issues: parsed.error.issues.map(({ path, message }) => ({
          path: path.join('.'),
          message,
        })),
      },
      { status: 400 },
    );
  }

  const run = parsed.data;
  const insert = await supabase
    .from('agent_runs')
    .insert({
      workspace_id: run.workspaceId,
      agent_id: run.agentId,
      created_by: user.id,
      idempotency_key: run.idempotencyKey,
      input: run.input,
    })
    .select(runFields)
    .single();

  if (!insert.error && insert.data) {
    return NextResponse.json({ run: insert.data, reused: false }, { status: 202 });
  }

  if (insert.error?.code === '23505') {
    const existing = await supabase
      .from('agent_runs')
      .select(runFields)
      .eq('workspace_id', run.workspaceId)
      .eq('created_by', user.id)
      .eq('idempotency_key', run.idempotencyKey)
      .maybeSingle();

    if (existing.error) {
      return NextResponse.json({ error: 'Could not verify the existing idempotent request.' }, { status: 500 });
    }
    if (!existing.data) {
      return NextResponse.json({ error: 'The idempotency key is already in use.' }, { status: 409 });
    }
    if (existing.data.agent_id !== run.agentId || existing.data.input !== run.input) {
      return NextResponse.json(
        { error: 'The idempotency key was already used with a different request.' },
        { status: 409 },
      );
    }
    return NextResponse.json({ run: existing.data, reused: true }, { status: 200 });
  }

  if (insert.error?.code === '42501') {
    return NextResponse.json({ error: 'You do not have permission to create runs in this workspace.' }, { status: 403 });
  }
  if (insert.error?.code === '23503') {
    return NextResponse.json({ error: 'The agent does not exist in the requested workspace.' }, { status: 404 });
  }
  return NextResponse.json({ error: 'Could not create the agent run.' }, { status: 500 });
}

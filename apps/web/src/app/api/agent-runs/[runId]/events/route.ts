import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/server/supabase/server';

const runIdSchema = z.string().uuid();
type RouteContext = { params: Promise<{ runId: string }> };

export async function GET(request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { runId } = await context.params;
  if (!runIdSchema.safeParse(runId).success) {
    return NextResponse.json({ error: 'A valid runId is required.' }, { status: 400 });
  }

  const url = new URL(request.url);
  const after = Number(url.searchParams.get('after') ?? '0');
  if (!Number.isSafeInteger(after) || after < 0) {
    return NextResponse.json({ error: 'after must be a non-negative integer.' }, { status: 400 });
  }

  const run = await supabase.from('agent_runs').select('id').eq('id', runId).maybeSingle();
  if (run.error) return NextResponse.json({ error: 'Could not load the agent run.' }, { status: 500 });
  if (!run.data) return NextResponse.json({ error: 'Agent run not found.' }, { status: 404 });

  const { data, error } = await supabase
    .from('agent_run_events')
    .select('id,run_id,workspace_id,sequence,correlation_id,event_type,payload,occurred_at')
    .eq('run_id', runId)
    .gt('sequence', after)
    .order('sequence', { ascending: true })
    .limit(100);

  if (error) return NextResponse.json({ error: 'Could not load agent run events.' }, { status: 500 });
  return NextResponse.json({ events: data, nextAfter: data.at(-1)?.sequence ?? after });
}

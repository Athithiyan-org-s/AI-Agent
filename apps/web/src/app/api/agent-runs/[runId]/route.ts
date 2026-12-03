import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/server/supabase/server';

const runIdSchema = z.string().uuid();
const runFields =
  'id,workspace_id,agent_id,created_by,idempotency_key,input,status,output,error_code,correlation_id,started_at,finished_at,created_at,updated_at';

type RouteContext = { params: Promise<{ runId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { runId } = await context.params;
  if (!runIdSchema.safeParse(runId).success) {
    return NextResponse.json({ error: 'A valid runId is required.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('agent_runs')
    .select(runFields)
    .eq('id', runId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: 'Could not load the agent run.' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Agent run not found.' }, { status: 404 });
  return NextResponse.json({ run: data });
}

export async function PATCH(_request: Request, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { runId } = await context.params;
  if (!runIdSchema.safeParse(runId).success) {
    return NextResponse.json({ error: 'A valid runId is required.' }, { status: 400 });
  }

  const current = await supabase
    .from('agent_runs')
    .select(runFields)
    .eq('id', runId)
    .maybeSingle();

  if (current.error) return NextResponse.json({ error: 'Could not load the agent run.' }, { status: 500 });
  if (!current.data) return NextResponse.json({ error: 'Agent run not found.' }, { status: 404 });
  if (current.data.created_by !== user.id) {
    return NextResponse.json({ error: 'Only the run creator can cancel this run.' }, { status: 403 });
  }
  if (current.data.status === 'cancelled') {
    return NextResponse.json({ run: current.data, cancelled: true });
  }
  if (!['queued', 'running', 'awaiting_approval'].includes(current.data.status)) {
    return NextResponse.json({ error: 'A terminal run cannot be cancelled.' }, { status: 409 });
  }

  const updated = await supabase
    .from('agent_runs')
    .update({ status: 'cancelled' })
    .eq('id', runId)
    .in('status', ['queued', 'running', 'awaiting_approval'])
    .select(runFields)
    .maybeSingle();

  if (updated.error) {
    if (updated.error.code === '42501') {
      return NextResponse.json({ error: 'Run cancellation is not permitted.' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Could not cancel the agent run.' }, { status: 500 });
  }
  if (updated.data) return NextResponse.json({ run: updated.data, cancelled: true });

  const latest = await supabase
    .from('agent_runs')
    .select(runFields)
    .eq('id', runId)
    .maybeSingle();
  if (latest.data?.status === 'cancelled') {
    return NextResponse.json({ run: latest.data, cancelled: true });
  }
  return NextResponse.json({ error: 'The run changed state before cancellation completed.' }, { status: 409 });
}

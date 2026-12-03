import { agentDefinitionSchema } from '@ai-platform/contracts';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/server/supabase/server';

const createAgentSchema = agentDefinitionSchema.omit({ id: true });
const workspaceIdSchema = z.string().uuid();
const agentFields =
  'id,workspace_id,created_by,name,instructions,provider_id,model_id,tool_allowlist,memory_scope,autonomy_level,max_steps,timeout_ms,max_output_tokens,created_at,updated_at';

export async function GET(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const workspaceId = new URL(request.url).searchParams.get('workspaceId');
  if (!workspaceId || !workspaceIdSchema.safeParse(workspaceId).success) {
    return NextResponse.json(
      { error: 'A valid workspaceId is required.' },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from('agents')
    .select(agentFields)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: 'Could not load agents for this workspace.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ agents: data });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = createAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid agent definition.',
        issues: parsed.error.issues.map(({ path, message }) => ({
          path: path.join('.'),
          message,
        })),
      },
      { status: 400 },
    );
  }

  const definition = parsed.data;
  const { data, error } = await supabase
    .from('agents')
    .insert({
      workspace_id: definition.workspaceId,
      created_by: user.id,
      name: definition.name,
      instructions: definition.instructions,
      provider_id: definition.model.providerId,
      model_id: definition.model.modelId,
      tool_allowlist: definition.toolAllowlist,
      memory_scope: definition.memoryScope,
      autonomy_level: definition.autonomy,
      max_steps: definition.budget.maxSteps,
      timeout_ms: definition.budget.timeoutMs,
      max_output_tokens: definition.budget.maxOutputTokens,
    })
    .select(agentFields)
    .single();

  if (error) {
    if (error.code === '42501') {
      return NextResponse.json(
        { error: 'You do not have permission to create agents in this workspace.' },
        { status: 403 },
      );
    }
    if (['23503', '23514', '23502'].includes(error.code ?? '')) {
      return NextResponse.json(
        { error: 'The agent definition conflicts with workspace or database constraints.' },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: 'Could not create the agent.' },
      { status: 500 },
    );
  }

  return NextResponse.json({ agent: data }, { status: 201 });
}

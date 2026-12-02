import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';
export async function GET() {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: members, error } = await s
    .from('workspace_members')
    .select('workspace_id,role,status')
    .eq('user_id', user.id)
    .eq('status', 'active');
  if (error)
    return NextResponse.json(
      { error: 'Could not load memberships' },
      { status: 500 },
    );
  const ids = (members || []).map((m) => m.workspace_id);
  const { data: workspaces } = ids.length
    ? await s
        .from('workspaces')
        .select('id,name,kind,organization_id,created_at')
        .in('id', ids)
    : { data: [] };
  const rows = (members || []).map((m) => ({
    ...m,
    workspaces: (workspaces || []).find((w) => w.id === m.workspace_id) || null,
  }));
  return NextResponse.json({ workspaces: rows });
}
export async function POST(request: Request) {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const b = await request.json().catch(() => null);
  if (
    !b ||
    typeof b.name !== 'string' ||
    typeof b.slug !== 'string' ||
    typeof b.workspaceName !== 'string'
  )
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
  const { data, error } = await s.rpc('create_organization_workspace', {
    p_organization_name: b.name,
    p_slug: b.slug.toLowerCase(),
    p_workspace_name: b.workspaceName,
  });
  if (error)
    return NextResponse.json(
      {
        error:
          error.code === '23505'
            ? 'Slug already exists.'
            : 'Organization creation failed.',
      },
      { status: 400 },
    );
  return NextResponse.json({ workspaceId: data }, { status: 201 });
}

import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';
type Context = { params: Promise<{ workspaceId: string }> };

export async function GET(_request: Request, context: Context) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { workspaceId } = await context.params;
  const { data: workspace, error } = await supabase.from('workspaces')
    .select('id,name,kind,organization_id,created_by,updated_at')
    .eq('id', workspaceId).maybeSingle();
  if (error || !workspace) return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
  let organization = null;
  if (workspace.organization_id) {
    const { data } = await supabase.from('organizations').select('id,name,slug').eq('id', workspace.organization_id).maybeSingle();
    organization = data;
  }
  return NextResponse.json({ workspace, organization });
}

export async function PATCH(request: Request, context: Context) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { workspaceId } = await context.params;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.workspaceName !== 'string') return NextResponse.json({ error: 'Workspace name required' }, { status: 400 });
  const orgName = body.organizationName;
  const slug = body.organizationSlug;
  if ((orgName !== undefined && typeof orgName !== 'string') || (slug !== undefined && typeof slug !== 'string')) {
    return NextResponse.json({ error: 'Invalid organization settings' }, { status: 400 });
  }
  const { data, error } = await supabase.rpc('update_workspace_settings', {
    p_workspace_id: workspaceId,
    p_workspace_name: body.workspaceName.trim(),
    p_organization_name: typeof orgName === 'string' ? orgName.trim() : null,
    p_organization_slug: typeof slug === 'string' ? slug.trim().toLowerCase() : null,
  });
  if (error) return NextResponse.json({ error: error.code === '23505' ? 'Organization slug already exists.' : 'Workspace settings update denied.' }, { status: 403 });
  return NextResponse.json({ workspaceId: data });
}

import { pythonPrimary, pythonUnavailable } from '@/server/python-primary';
import { NextResponse } from 'next/server';
import {
  changePythonWorkspaceMember,
  removePythonWorkspaceMember,
} from '@/server/workspaces/python-mutations';
import { readPythonWorkspaceMembers } from '@/server/workspaces/python-reads';
import { createSupabaseServerClient } from '@/server/supabase/server';
type C = { params: Promise<{ workspaceId: string }> };
export async function GET(_: Request, ctx: C) {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { workspaceId } = await ctx.params;
  if (process.env.PYTHON_WORKSPACE_READS_ENABLED === 'true') {
    const {
      data: { session },
    } = await s.auth.getSession();
    if (!session || session.user.id !== user.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return readPythonWorkspaceMembers(
      process.env.PYTHON_CORE_URL ?? '',
      session.access_token,
      workspaceId,
      user.id,
    );
  }
  if (pythonPrimary()) return pythonUnavailable();
  const { data: m } = await s
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();
  if (!m || !['owner', 'admin'].includes(m.role))
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { data, error } = await s
    .from('workspace_members')
    .select('id,user_id,role,status,joined_at')
    .eq('workspace_id', workspaceId);
  if (error)
    return NextResponse.json({ error: 'Unavailable' }, { status: 500 });
  return NextResponse.json({ members: data });
}
export async function PATCH(req: Request, ctx: C) {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { workspaceId } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (
    !b ||
    typeof b.userId !== 'string' ||
    !['admin', 'manager', 'member', 'viewer'].includes(b.role)
  )
    return NextResponse.json({ error: 'Invalid role change' }, { status: 400 });
  if (process.env.PYTHON_WORKSPACE_MUTATIONS_ENABLED === 'true') {
    const {
      data: { session },
    } = await s.auth.getSession();
    if (!session || session.user.id !== user.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return changePythonWorkspaceMember(
      process.env.PYTHON_CORE_URL ?? '',
      session.access_token,
      workspaceId,
      { userId: b.userId, role: b.role },
    );
  }
  if (pythonPrimary()) return pythonUnavailable();
  const { data, error } = await s
    .from('workspace_members')
    .update({ role: b.role })
    .eq('workspace_id', workspaceId)
    .eq('user_id', b.userId)
    .select()
    .maybeSingle();
  if (error || !data)
    return NextResponse.json(
      { error: 'Role change denied by policy' },
      { status: 403 },
    );
  return NextResponse.json({ member: data });
}
export async function DELETE(req: Request, ctx: C) {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { workspaceId } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (typeof b?.userId !== 'string')
    return NextResponse.json({ error: 'Member id required' }, { status: 400 });
  if (process.env.PYTHON_WORKSPACE_MUTATIONS_ENABLED === 'true') {
    const {
      data: { session },
    } = await s.auth.getSession();
    if (!session || session.user.id !== user.id)
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return removePythonWorkspaceMember(
      process.env.PYTHON_CORE_URL ?? '',
      session.access_token,
      workspaceId,
      b.userId,
    );
  }
  if (pythonPrimary()) return pythonUnavailable();
  const { data, error } = await s
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', b.userId)
    .select('user_id')
    .maybeSingle();
  if (error || !data)
    return NextResponse.json(
      { error: 'Removal denied by policy' },
      { status: 403 },
    );
  return NextResponse.json({ ok: true });
}

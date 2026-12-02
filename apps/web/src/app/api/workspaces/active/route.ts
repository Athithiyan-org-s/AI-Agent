import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const cookieStore = await cookies();
  const requested = cookieStore.get('active-workspace')?.value;
  if (requested) {
    const { data: valid } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('workspace_id', requested)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();
    if (valid)
      return NextResponse.json({ activeWorkspaceId: valid.workspace_id });
  }
  const { data: membership } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('joined_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return NextResponse.json({
    activeWorkspaceId: membership?.workspace_id || null,
  });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.workspaceId !== 'string')
    return NextResponse.json(
      { error: 'Workspace id required' },
      { status: 400 },
    );
  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('workspace_id', body.workspaceId)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();
  if (!data)
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  const response = NextResponse.json({ activeWorkspaceId: data.workspace_id });
  response.cookies.set('active-workspace', data.workspace_id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 2592000,
  });
  return response;
}

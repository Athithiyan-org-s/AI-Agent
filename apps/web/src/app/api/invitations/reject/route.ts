import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.token !== 'string' || body.token.length < 32 || body.token.length > 512) {
    return NextResponse.json({ error: 'Invalid invitation token' }, { status: 400 });
  }
  const { data, error } = await supabase.rpc('reject_workspace_invitation', { invitation_token: body.token });
  if (error) return NextResponse.json({ error: 'Invitation expired, revoked, or identity mismatch' }, { status: 400 });
  return NextResponse.json({ workspaceId: data, rejected: true });
}

import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { deliverInvitation } from '@/server/invitations/email-provider';

type Context = { params: Promise<{ workspaceId: string; invitationId: string }> };

export async function POST(request: Request, context: Context) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { workspaceId, invitationId } = await context.params;
  const { data: invitation, error: lookupError } = await supabase
    .from('invitations')
    .select('id, invited_email, role, expires_at')
    .eq('workspace_id', workspaceId)
    .eq('id', invitationId)
    .eq('status', 'pending')
    .maybeSingle();
  if (lookupError || !invitation) return NextResponse.json({ error: 'Invitation not found or not authorized' }, { status: 404 });

  const configured = Boolean(process.env.RESEND_API_KEY && process.env.INVITATION_FROM_EMAIL);
  if (!configured && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Email delivery is not configured.' }, { status: 503 });
  }

  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.NODE_ENV === 'production' && !configuredOrigin) {
    return NextResponse.json({ error: 'Application URL is not configured.' }, { status: 500 });
  }
  const origin = configuredOrigin || new URL(request.url).origin;
  if (process.env.NODE_ENV === 'production' && new URL(origin).protocol !== 'https:') {
    return NextResponse.json({ error: 'Application URL must use HTTPS.' }, { status: 500 });
  }

  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const { error: rotateError } = await supabase.rpc('resend_workspace_invitation', {
    p_invitation_id: invitationId,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
  });
  if (rotateError) return NextResponse.json({ error: 'Invitation resend is not authorized.' }, { status: 403 });

  const acceptUrl = new URL('/invite/accept', origin);
  acceptUrl.searchParams.set('token', token);
  const { data: workspace } = await supabase.from('workspaces').select('name').eq('id', workspaceId).maybeSingle();
  try {
    const delivery = await deliverInvitation({
      to: invitation.invited_email,
      workspaceName: workspace?.name || 'workspace',
      role: invitation.role,
      acceptUrl: acceptUrl.toString(),
      expiresAt,
    });
    if (delivery.status === 'sent') return NextResponse.json({ delivery: 'sent', expiresAt });
    if (process.env.NODE_ENV === 'production') {
      await supabase.from('invitations').update({ status: 'revoked' }).eq('id', invitationId);
      return NextResponse.json({ error: 'Email delivery is unavailable; invitation revoked.' }, { status: 503 });
    }
    return NextResponse.json({ delivery: 'not_configured', developmentPreviewUrl: acceptUrl.toString(), expiresAt });
  } catch {
    await supabase.from('invitations').update({ status: 'revoked' }).eq('id', invitationId);
    return NextResponse.json({ error: 'Delivery failed; invitation was revoked.' }, { status: 502 });
  }
}

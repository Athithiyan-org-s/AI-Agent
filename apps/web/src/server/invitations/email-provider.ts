import { brand } from '@/lib/brand';

export type InvitationEmail = {
  to: string;
  workspaceName: string;
  role: string;
  acceptUrl: string;
  expiresAt: string;
};

export type DeliveryResult = {
  status: 'sent' | 'not_configured';
  provider: string;
};

export interface InvitationEmailProvider {
  send(input: InvitationEmail): Promise<DeliveryResult>;
}

class NoopInvitationProvider implements InvitationEmailProvider {
  async send(): Promise<DeliveryResult> {
    return { status: 'not_configured', provider: 'none' };
  }
}

class ResendInvitationProvider implements InvitationEmailProvider {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(input: InvitationEmail): Promise<DeliveryResult> {
    const escapeHtml = (value: string) =>
      value.replace(
        /[&<>"']/g,
        (character) =>
          ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
          })[character]!,
      );

    const html =
      '<p>You have been invited to join <strong>' +
      escapeHtml(input.workspaceName) +
      '</strong> as ' +
      escapeHtml(input.role) +
      '.</p><p><a href="' +
      escapeHtml(input.acceptUrl) +
      '">Accept invitation</a></p><p>This link expires ' +
      escapeHtml(new Date(input.expiresAt).toUTCString()) +
      '.</p>';

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + this.apiKey,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: this.from,
        to: [input.to],
        subject: `${brand.name}: Invitation to ${input.workspaceName}`,
        html,
      }),
    });

    if (!response.ok)
      throw new Error('Invitation email provider rejected the request');
    return { status: 'sent', provider: 'resend' };
  }
}

export function isInvitationEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() &&
      process.env.INVITATION_FROM_EMAIL?.trim(),
  );
}

export function invitationEmailProvider(): InvitationEmailProvider {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.INVITATION_FROM_EMAIL?.trim();
  return key && from
    ? new ResendInvitationProvider(key, from)
    : new NoopInvitationProvider();
}

export async function deliverInvitation(
  input: InvitationEmail,
): Promise<DeliveryResult> {
  return invitationEmailProvider().send(input);
}

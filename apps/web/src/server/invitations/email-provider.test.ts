import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deliverInvitation,
  isInvitationEmailConfigured,
} from './email-provider';

const invitation = {
  to: 'member@example.test',
  workspaceName: 'Example workspace',
  role: 'member',
  acceptUrl: 'https://app.example.test/invite/accept?token=synthetic-token',
  expiresAt: '2026-12-05T12:00:00.000Z',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('invitation email provider', () => {
  it('fails closed when the provider key or sender is missing', async () => {
    vi.stubEnv('RESEND_API_KEY', 'test-key');
    vi.stubEnv('INVITATION_FROM_EMAIL', '');
    expect(isInvitationEmailConfigured()).toBe(false);
    await expect(deliverInvitation(invitation)).resolves.toEqual({
      status: 'not_configured',
      provider: 'none',
    });
  });

  it('sends through Resend using server-only credentials', async () => {
    vi.stubEnv('RESEND_API_KEY', 'synthetic-test-key');
    vi.stubEnv('INVITATION_FROM_EMAIL', 'ThinkFrame <no-reply@example.test>');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);

    expect(isInvitationEmailConfigured()).toBe(true);
    await expect(deliverInvitation(invitation)).resolves.toEqual({
      status: 'sent',
      provider: 'resend',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining(
          '"subject":"ThinkFrame: Invitation to Example workspace"',
        ),
        signal: expect.any(AbortSignal),
        headers: expect.objectContaining({
          Authorization: 'Bearer synthetic-test-key',
        }),
      }),
    );
  });

  it('surfaces provider failures without exposing credentials', async () => {
    vi.stubEnv('RESEND_API_KEY', 'synthetic-test-key');
    vi.stubEnv('INVITATION_FROM_EMAIL', 'ThinkFrame <no-reply@example.test>');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    await expect(deliverInvitation(invitation)).rejects.toThrow(
      'Invitation email provider rejected the request',
    );
  });
});

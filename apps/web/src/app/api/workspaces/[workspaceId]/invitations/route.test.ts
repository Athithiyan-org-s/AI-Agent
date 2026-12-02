import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  auth,
  from,
  createSupabaseServerClient,
  deliverInvitation,
  isInvitationEmailConfigured,
} = vi.hoisted(() => ({
  auth: { getUser: vi.fn() },
  from: vi.fn(),
  createSupabaseServerClient: vi.fn(),
  deliverInvitation: vi.fn(),
  isInvitationEmailConfigured: vi.fn(),
}));

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));
vi.mock('@/server/invitations/email-provider', () => ({
  deliverInvitation,
  isInvitationEmailConfigured,
}));

import { POST } from './route';

const request = (body: unknown) =>
  new Request(
    'https://app.example.test/api/workspaces/workspace-1/invitations',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );

describe('workspace invitation creation endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://app.example.test');
    vi.stubEnv('RESEND_API_KEY', '');
    vi.stubEnv('INVITATION_FROM_EMAIL', '');
    createSupabaseServerClient.mockResolvedValue({ auth, from });
    auth.getUser.mockResolvedValue({
      data: { user: { id: 'owner-1', email: 'owner@example.test' } },
    });
    isInvitationEmailConfigured.mockReturnValue(false);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('rejects unauthenticated callers', async () => {
    auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    const response = await POST(
      request({ email: 'invitee@example.test', role: 'member' }),
      {
        params: Promise.resolve({ workspaceId: 'workspace-1' }),
      },
    );
    expect(response.status).toBe(401);
    expect(from).not.toHaveBeenCalled();
  });

  it('fails closed before inserting an invitation when production email is not configured', async () => {
    const response = await POST(
      request({ email: 'invitee@example.test', role: 'member' }),
      {
        params: Promise.resolve({ workspaceId: 'workspace-1' }),
      },
    );
    expect(response.status).toBe(503);
    expect(from).not.toHaveBeenCalled();
    expect(deliverInvitation).not.toHaveBeenCalled();
  });

  it('rejects unsupported roles before querying the database', async () => {
    isInvitationEmailConfigured.mockReturnValue(true);
    const response = await POST(
      request({ email: 'invitee@example.test', role: 'owner' }),
      {
        params: Promise.resolve({ workspaceId: 'workspace-1' }),
      },
    );
    expect(response.status).toBe(400);
    expect(from).not.toHaveBeenCalled();
  });
});

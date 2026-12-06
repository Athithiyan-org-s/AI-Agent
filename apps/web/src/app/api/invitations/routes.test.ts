import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, rpc, createSupabaseServerClient } = vi.hoisted(() => {
  const auth = { getUser: vi.fn() };
  const rpc = vi.fn();
  return {
    auth,
    rpc,
    createSupabaseServerClient: vi.fn(async () => ({ auth, rpc })),
  };
});

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import { POST as acceptInvitation } from './accept/route';
import { POST as rejectInvitation } from './reject/route';

const request = (body: unknown) =>
  new Request('https://app.example.test/api/invitations/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('invitation acceptance and rejection endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'invitee@example.test' } },
    });
    rpc.mockResolvedValue({ data: 'workspace-1', error: null });
  });

  it('requires an authenticated account before accepting', async () => {
    auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    const response = await acceptInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('rejects malformed invitation tokens', async () => {
    const response = await acceptInvitation(request({ token: 'short' }));
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('returns 410 when the database persists an expired invitation', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const response = await acceptInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(410);
    expect((await response.json()).error).toMatch(/expired/i);
  });

  it('returns the accepted workspace after a successful database transition', async () => {
    const response = await acceptInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('accept_workspace_invitation', {
      invitation_token: 'a'.repeat(40),
    });
    expect(await response.json()).toEqual({ workspaceId: 'workspace-1' });
  });

  it('returns a stable conflict for an existing membership without exposing database details', async () => {
    rpc.mockResolvedValueOnce({
      data: null,
      error: { code: 'PT409', message: 'workspace membership already exists' },
    });
    const response = await acceptInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error:
        'A membership already exists for this workspace. Contact a workspace administrator.',
      code: 'WORKSPACE_MEMBERSHIP_EXISTS',
    });
  });

  it('requires an authenticated account before rejecting', async () => {
    auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    const response = await rejectInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it('returns 410 when an expired invitation is rejected', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const response = await rejectInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(410);
  });

  it('returns a successful rejection after the database transition', async () => {
    const response = await rejectInvitation(request({ token: 'a'.repeat(40) }));
    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith('reject_workspace_invitation', {
      invitation_token: 'a'.repeat(40),
    });
    expect(await response.json()).toEqual({
      workspaceId: 'workspace-1',
      rejected: true,
    });
  });
});

// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env, getUser, rpc, admin, authClient } = vi.hoisted(() => ({
  env: vi.fn(),
  getUser: vi.fn(),
  rpc: vi.fn(),
  admin: vi.fn(),
  authClient: vi.fn(),
}));
vi.mock('@/server/env.server', () => ({ getServerEnv: env }));
vi.mock('@/server/supabase/server', () => ({
  createSupabaseServerClient: authClient,
}));
vi.mock('@/server/supabase/admin', () => ({
  createSupabaseAdminClient: admin,
}));

import { GET } from './route';

const workspaceId = '11111111-1111-4111-8111-111111111111';
const userId = '22222222-2222-4222-8222-222222222222';
const from = '2026-01-01T00:00:00Z';
const to = '2026-01-02T00:00:00Z';
const report = {
  workspaceId,
  from,
  to,
  attempts: 2,
  settledAttempts: 1,
  ambiguousAttempts: 1,
  unknownCostAttempts: 1,
  settledInputTokens: '9007199254740993',
  settledOutputTokens: '2',
  settledTotalTokens: '9007199254740995',
  inferenceEnabled: false,
};

function request(extra = '') {
  return new Request(
    'https://app.example.test/api/ai/usage?workspaceId=' +
      workspaceId +
      '&from=' +
      from +
      '&to=' +
      to +
      extra,
  );
}

describe('workspace usage reporting', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    env.mockReturnValue({ AI_GATEWAY_USAGE_ENABLED: true });
    getUser.mockResolvedValue({
      data: { user: { id: userId, email_confirmed_at: from } },
    });
    authClient.mockResolvedValue({ auth: { getUser } });
    admin.mockReturnValue({ rpc });
    rpc.mockReturnValue({
      abortSignal: vi.fn().mockResolvedValue({ data: report, error: null }),
    });
  });

  it('rejects disabled and unauthenticated requests before privileged access', async () => {
    env.mockReturnValueOnce({ AI_GATEWAY_USAGE_ENABLED: false });
    expect((await GET(request())).status).toBe(404);
    getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await GET(request())).status).toBe(401);
    expect(admin).not.toHaveBeenCalled();
  });

  it('takes the actor from Auth and preserves exact token totals', async () => {
    const response = await GET(request('&userId=forged'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(rpc).toHaveBeenCalledWith('read_ai_workspace_usage', {
      p_workspace_id: workspaceId,
      p_user_id: userId,
      p_from: from,
      p_to: to,
    });
    expect((await response.json()).data).toEqual(report);
  });

  it('rejects duplicate query values before privileged access', async () => {
    const response = await GET(request('&workspaceId=' + workspaceId));
    expect(response.status).toBe(400);
    expect(admin).not.toHaveBeenCalled();
  });

  it('honors the database membership denial', async () => {
    rpc.mockReturnValueOnce({
      abortSignal: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '42501', message: 'private detail' },
      }),
    });
    const response = await GET(request());
    expect(response.status).toBe(403);
    expect(JSON.stringify(await response.json())).not.toContain('private detail');
  });

  it('rejects a mismatched workspace report', async () => {
    rpc.mockReturnValueOnce({
      abortSignal: vi.fn().mockResolvedValue({
        data: { ...report, workspaceId: userId },
        error: null,
      }),
    });
    expect((await GET(request())).status).toBe(503);
  });
});

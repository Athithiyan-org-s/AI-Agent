// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env, admin, rpc, remove } = vi.hoisted(() => ({
  env: vi.fn(),
  admin: vi.fn(),
  rpc: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('@/server/env.server', () => ({ getServerEnv: env }));
vi.mock('@/server/supabase/admin', () => ({
  createSupabaseAdminClient: admin,
}));

import { POST } from './route';

const secret = 'synthetic-cleanup-credential-for-tests';
const path =
  '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.png';

function request(authorization?: string) {
  return new Request('https://app.example.test/api/internal/avatar-cleanup', {
    method: 'POST',
    headers: authorization ? { authorization } : {},
    body: JSON.stringify({ path: 'caller-controlled' }),
  });
}

describe('durable avatar worker', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    env.mockReturnValue({ AVATAR_CLEANUP_SECRET: secret });
    admin.mockReturnValue({ rpc, storage: { from: () => ({ remove }) } });
    rpc.mockImplementation(async (name) => ({
      data: name === 'claim_profile_avatar_cleanup' ? [path] : true,
      error: null,
    }));
    remove.mockResolvedValue({ error: null });
  });

  it('is disabled without its dedicated secret', async () => {
    env.mockReturnValueOnce({});
    expect((await POST(request('Bearer ' + secret))).status).toBe(404);
    expect(admin).not.toHaveBeenCalled();
  });

  it('rejects a caller without the dedicated authorization', async () => {
    expect((await POST(request('Bearer invalid'))).status).toBe(401);
    expect(admin).not.toHaveBeenCalled();
  });

  it('deletes only claimed paths and acknowledges confirmed absence', async () => {
    const result = await POST(request('Bearer ' + secret));
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({
      claimed: 1,
      completed: 1,
      pending: 0,
    });
    expect(remove).toHaveBeenCalledWith([path]);
    expect(rpc).toHaveBeenCalledWith('finish_profile_avatar_cleanup_job', {
      p_path: path,
    });
  });

  it('does not acknowledge an uncertain storage removal', async () => {
    remove.mockRejectedValueOnce(new Error('private storage error'));
    const result = await POST(request('Bearer ' + secret));
    expect(await result.json()).toEqual({
      claimed: 1,
      completed: 0,
      pending: 1,
    });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('fails closed for an invalid claim result', async () => {
    rpc.mockResolvedValueOnce({ data: ['invalid/path'], error: null });
    expect((await POST(request('Bearer ' + secret))).status).toBe(503);
    expect(remove).not.toHaveBeenCalled();
  });
});

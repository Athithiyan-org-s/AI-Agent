// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env, refresh } = vi.hoisted(() => ({
  env: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('@/server/env.server', () => ({ getServerEnv: env }));
vi.mock('@/server/ai/registry', () => ({ refreshRegistry: refresh }));

import { POST } from './route';

const secret = 'synthetic-refresh-secret-for-tests-only';

function request(authorization?: string) {
  const url = 'https://app.example.test/api/internal/ai/catalog/refresh';
  return new Request(url, {
    method: 'POST',
    headers: authorization ? { authorization } : {},
  });
}

describe('trusted catalog publication endpoint', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    env.mockReturnValue({
      AI_PERSISTENT_CATALOG_ENABLED: true,
      AI_CATALOG_REFRESH_SECRET: secret,
    });
    refresh.mockResolvedValue({
      status: 'published',
      snapshotId: 'synthetic-id',
      verifiedHostedFree: 0,
    });
  });

  it('is disabled unless persistent mode is enabled', async () => {
    env.mockReturnValueOnce({ AI_PERSISTENT_CATALOG_ENABLED: false });
    expect((await POST(request('Bearer ' + secret))).status).toBe(404);
    expect(refresh).not.toHaveBeenCalled();
  });

  it.each([undefined, 'Bearer invalid', secret])(
    'denies invalid authorization',
    async (header) => {
      expect((await POST(request(header))).status).toBe(401);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('allows only the dedicated refresh credential', async () => {
    const response = await POST(request('Bearer ' + secret));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.json()).data.verifiedHostedFree).toBe(0);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('reports publication cooldown and sanitizes failures', async () => {
    refresh.mockResolvedValueOnce({ status: 'cooldown' });
    expect((await POST(request('Bearer ' + secret))).status).toBe(429);
    refresh.mockRejectedValueOnce(new Error('private details'));
    const response = await POST(request('Bearer ' + secret));
    expect(response.status).toBe(503);
    expect(JSON.stringify(await response.json())).not.toContain(
      'private details',
    );
  });
});

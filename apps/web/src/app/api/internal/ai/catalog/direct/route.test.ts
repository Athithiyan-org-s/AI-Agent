// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { env, createAdapter, discover } = vi.hoisted(() => ({
  env: vi.fn(),
  createAdapter: vi.fn(),
  discover: vi.fn(),
}));

vi.mock('@/server/env.server', () => ({ getServerEnv: env }));
vi.mock('@/server/ai/direct-catalog', () => ({
  createDirectCatalogAdapter: createAdapter,
  DirectCatalogError: class extends Error {},
}));

import { POST } from './route';

const secret = 'synthetic-direct-discovery-secret-only';
const base = 'https://app.example.test/api/internal/ai/catalog/direct';

function request(provider: string, authorized = true) {
  return new Request(base + '?provider=' + provider, {
    method: 'POST',
    headers: authorized ? { authorization: 'Bearer ' + secret } : {},
  });
}

describe('operator direct discovery endpoint', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    env.mockReturnValue({
      AI_DIRECT_DISCOVERY_ENABLED: true,
      AI_CATALOG_REFRESH_SECRET: secret,
      GOOGLE_GENERATIVE_AI_API_KEY: 'synthetic-gemini',
      GROQ_API_KEY: 'synthetic-groq',
    });
    createAdapter.mockReturnValue({ discover });
    discover.mockResolvedValue({
      models: [],
      totalDiscovered: 0,
      verifiedHostedFree: 0,
      zeroPriceCandidates: 0,
    });
  });

  it('denies disabled and unauthorized access before creating adapters', async () => {
    env.mockReturnValueOnce({ AI_DIRECT_DISCOVERY_ENABLED: false });
    expect((await POST(request('groq'))).status).toBe(404);
    expect((await POST(request('gemini', false))).status).toBe(401);
    expect(createAdapter).not.toHaveBeenCalled();
  });

  it('rejects unknown or repeated provider selections', async () => {
    expect((await POST(request('other'))).status).toBe(400);
    const repeated = request('groq&provider=gemini');
    expect((await POST(repeated)).status).toBe(400);
    expect(createAdapter).not.toHaveBeenCalled();
  });

  it('selects only server-configured credentials and disables inference', async () => {
    const response = await POST(request('gemini'));
    expect(createAdapter).toHaveBeenCalledWith('gemini', 'synthetic-gemini');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body.data.inferenceEnabled).toBe(false);
    expect(body.data.verifiedHostedFree).toBe(0);
    expect(JSON.stringify(body)).not.toContain('synthetic-gemini');
    await POST(request('groq'));
    expect(createAdapter).toHaveBeenCalledWith('groq', 'synthetic-groq');
  });
});

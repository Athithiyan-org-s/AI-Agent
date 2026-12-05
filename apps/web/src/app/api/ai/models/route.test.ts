// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClient, discover, getUser, membership } = vi.hoisted(() => ({
  createClient: vi.fn(),
  discover: vi.fn(),
  getUser: vi.fn(),
  membership: vi.fn(),
}));

vi.mock('@/server/supabase/server', () => ({
  createSupabaseServerClient: createClient,
}));
vi.mock('@/server/ai/catalog', () => ({
  providerCatalog: { discover },
}));

import { GET } from './route';

function request(query = '') {
  return new Request('https://app.example.test/api/ai/models' + query);
}

describe('authenticated provider discovery', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getUser.mockResolvedValue({
      data: {
        user: { id: 'test-user', email_confirmed_at: '2026-12-05' },
      },
    });
    membership.mockResolvedValue({
      data: { workspace_id: 'test-workspace' },
      error: null,
    });
    createClient.mockResolvedValue({
      auth: { getUser },
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({ limit: () => ({ maybeSingle: membership }) }),
          }),
        }),
      }),
    });
    discover.mockResolvedValue({
      discoveredAt: '2026-12-05T00:00:00.000Z',
      totalDiscovered: 2,
      zeroPriceCandidates: 1,
      verifiedHostedFree: 0,
      models: [
        {
          providerModelId: 'example/chat:free',
          catalogZeroPriceCandidate: true,
          freeEligible: false,
        },
        {
          providerModelId: 'example/paid',
          catalogZeroPriceCandidate: false,
          freeEligible: false,
        },
      ],
    });
  });

  it('blocks unauthenticated and unverified accounts before discovery', async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await GET(request())).status).toBe(401);
    getUser.mockResolvedValueOnce({ data: { user: { id: 'test-user' } } });
    expect((await GET(request())).status).toBe(401);
    expect(membership).not.toHaveBeenCalled();
    expect(discover).not.toHaveBeenCalled();
  });

  it('requires active membership before contacting the provider', async () => {
    membership.mockResolvedValueOnce({ data: null, error: null });
    expect((await GET(request())).status).toBe(403);
    expect(discover).not.toHaveBeenCalled();
  });

  it('validates pagination before discovery', async () => {
    expect((await GET(request('?limit=101'))).status).toBe(400);
    expect(discover).not.toHaveBeenCalled();
  });

  it('does not misrepresent candidates as verified free models', async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body.data).toMatchObject({
      totalDiscovered: 2,
      zeroPriceCandidates: 1,
      verifiedHostedFree: 0,
      inferenceEnabled: false,
      models: [{ providerModelId: 'example/chat:free', freeEligible: false }],
    });
  });

  it('supports bounded browsing of the full catalog', async () => {
    const response = await GET(request('?candidatesOnly=false&limit=1'));
    const body = await response.json();
    expect(body.data.models).toHaveLength(1);
    expect(body.data.nextOffset).toBe(1);
  });

  it('returns a sanitized error when the provider fails', async () => {
    discover.mockRejectedValueOnce(new Error('private upstream content'));
    const response = await GET(request());
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.code).toBe('CATALOG_UNAVAILABLE');
    expect(JSON.stringify(body)).not.toContain('private upstream content');
  });
});

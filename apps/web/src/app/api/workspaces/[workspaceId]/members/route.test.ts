import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, query, createSupabaseServerClient } = vi.hoisted(() => {
  const auth = { getUser: vi.fn() };
  const query = {
    delete: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn(),
  };
  query.delete.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.select.mockReturnValue(query);
  return {
    auth,
    query,
    createSupabaseServerClient: vi.fn(async () => ({
      auth,
      from: vi.fn(() => query),
    })),
  };
});

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import { DELETE } from './route';

describe('workspace member removal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getUser.mockResolvedValue({ data: { user: { id: 'admin-id' } } });
  });

  it('rejects a policy-filtered delete that removed no membership', async () => {
    query.maybeSingle.mockResolvedValue({ data: null, error: null });
    const request = new Request(
      'https://app.example.test/api/workspaces/workspace-id/members',
      {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: 'admin-id' }),
      },
    );

    const response = await DELETE(request, {
      params: Promise.resolve({ workspaceId: 'workspace-id' }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: 'Removal denied by policy',
    });
  });
});

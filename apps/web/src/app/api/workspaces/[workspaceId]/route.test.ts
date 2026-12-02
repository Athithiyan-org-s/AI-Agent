import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, workspaceQuery, organizationQuery, createSupabaseServerClient } =
  vi.hoisted(() => {
    function makeQuery() {
      const query = {
        select: vi.fn(),
        eq: vi.fn(),
        maybeSingle: vi.fn(),
      };
      query.select.mockReturnValue(query);
      query.eq.mockReturnValue(query);
      return query;
    }
    const auth = { getUser: vi.fn() };
    const workspaceQuery = makeQuery();
    const organizationQuery = makeQuery();
    return {
      auth,
      workspaceQuery,
      organizationQuery,
      createSupabaseServerClient: vi.fn(async () => ({
        auth,
        from: vi.fn((table: string) =>
          table === 'workspaces' ? workspaceQuery : organizationQuery,
        ),
      })),
    };
  });

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import { GET } from './route';

describe('workspace settings lookup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getUser.mockResolvedValue({ data: { user: { id: 'user-id' } } });
    workspaceQuery.maybeSingle.mockResolvedValue({
      data: {
        id: 'workspace-id',
        kind: 'organization',
        organization_id: 'organization-id',
      },
      error: null,
    });
  });

  it('returns an error when the required organization lookup fails', async () => {
    organizationQuery.maybeSingle.mockResolvedValue({
      data: null,
      error: new Error('query failed'),
    });
    const response = await GET(new Request('https://app.example.test'), {
      params: Promise.resolve({ workspaceId: 'workspace-id' }),
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'Organization settings unavailable',
    });
  });

  it('returns not found when an organization workspace has no visible organization', async () => {
    organizationQuery.maybeSingle.mockResolvedValue({
      data: null,
      error: null,
    });
    const response = await GET(new Request('https://app.example.test'), {
      params: Promise.resolve({ workspaceId: 'workspace-id' }),
    });

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Organization not found' });
  });
});

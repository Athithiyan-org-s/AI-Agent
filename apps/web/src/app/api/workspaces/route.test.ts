import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, membershipQuery, workspaceQuery, createSupabaseServerClient } =
  vi.hoisted(() => {
    function makeQuery() {
      const query = {
        select: vi.fn(),
        eq: vi.fn(),
        in: vi.fn(),
        then: vi.fn(),
      };
      query.select.mockReturnValue(query);
      query.eq.mockReturnValue(query);
      query.in.mockReturnValue(query);
      return query;
    }
    const auth = { getUser: vi.fn() };
    const membershipQuery = makeQuery();
    const workspaceQuery = makeQuery();
    return {
      auth,
      membershipQuery,
      workspaceQuery,
      createSupabaseServerClient: vi.fn(async () => ({
        auth,
        from: vi.fn((table: string) =>
          table === 'workspace_members' ? membershipQuery : workspaceQuery,
        ),
      })),
    };
  });

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import { GET } from './route';

describe('workspace listing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.getUser.mockResolvedValue({ data: { user: { id: 'user-id' } } });
    membershipQuery.then.mockImplementation((resolve) =>
      Promise.resolve({
        data: [
          { workspace_id: 'workspace-id', role: 'member', status: 'active' },
        ],
        error: null,
      }).then(resolve),
    );
    workspaceQuery.then.mockImplementation((resolve) =>
      Promise.resolve({ data: null, error: new Error('query failed') }).then(
        resolve,
      ),
    );
  });

  it('returns a failure when memberships load but workspace lookup fails', async () => {
    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'Could not load workspaces',
    });
  });
});

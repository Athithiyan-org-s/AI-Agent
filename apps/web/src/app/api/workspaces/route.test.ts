import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
    const auth = { getUser: vi.fn(), getSession: vi.fn() };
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

vi.mock('@/server/python-core', () => ({
  readPythonWorkspaces: vi.fn(),
  createPythonOrganization: vi.fn(),
}));

import { readPythonWorkspaces } from '@/server/python-core';
import { GET } from './route';

describe('workspace listing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('PYTHON_CORE_URL', '');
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

  afterEach(() => vi.unstubAllEnvs());

  it('returns a failure when memberships load but workspace lookup fails', async () => {
    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: 'Could not load workspaces',
    });
  });

  it('delegates only when the verified user matches the session', async () => {
    vi.stubEnv('PYTHON_CORE_URL', 'https://core.example');
    auth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'user-id' }, access_token: 'token' } },
    });
    const result = Response.json({ workspaces: [] });
    const bridge = vi.mocked(readPythonWorkspaces);
    bridge.mockResolvedValue(result as Awaited<ReturnType<typeof bridge>>);
    expect((await GET()).status).toBe(200);
    expect(readPythonWorkspaces).toHaveBeenCalledWith(
      'https://core.example',
      'token',
    );
    expect(membershipQuery.select).not.toHaveBeenCalled();
  });

  it('does not forward a mismatched session', async () => {
    vi.stubEnv('PYTHON_CORE_URL', 'https://core.example');
    auth.getSession.mockResolvedValue({
      data: {
        session: { user: { id: 'different-user' }, access_token: 'token' },
      },
    });
    expect((await GET()).status).toBe(401);
    expect(readPythonWorkspaces).not.toHaveBeenCalled();
    expect(membershipQuery.select).not.toHaveBeenCalled();
  });
});

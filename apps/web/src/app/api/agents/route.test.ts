import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, query, createSupabaseServerClient } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    insert: vi.fn(),
    single: vi.fn(),
  };
  const auth = { getUser: vi.fn() };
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

import { GET, POST } from './route';

const workspaceId = '11111111-1111-4111-8111-111111111111';

describe('agent definitions API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.insert.mockReturnValue(query);
    query.order.mockResolvedValue({ data: [], error: null });
    query.single.mockResolvedValue({
      data: { id: 'agent-id', workspace_id: workspaceId, name: 'Support agent' },
      error: null,
    });
    auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-id' } },
    });
  });

  it('requires an authenticated user to list agents', async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } });
    const response = await GET(
      new Request('https://app.example.test/api/agents?workspaceId=' + workspaceId),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'Unauthorized' });
  });

  it('validates the workspace filter before querying', async () => {
    const response = await GET(
      new Request('https://app.example.test/api/agents?workspaceId=invalid'),
    );

    expect(response.status).toBe(400);
    expect(query.select).not.toHaveBeenCalled();
  });

  it('lists only agents visible through workspace RLS', async () => {
    const response = await GET(
      new Request('https://app.example.test/api/agents?workspaceId=' + workspaceId),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ agents: [] });
    expect(query.eq).toHaveBeenCalledWith('workspace_id', workspaceId);
  });

  it('rejects invalid definitions before writing', async () => {
    const response = await POST(
      new Request('https://app.example.test/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, name: '' }),
      }),
    );

    expect(response.status).toBe(400);
    expect(query.insert).not.toHaveBeenCalled();
  });

  it('creates an agent using the authenticated user as creator', async () => {
    const response = await POST(
      new Request('https://app.example.test/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          name: 'Support agent',
          instructions: 'Answer support questions.',
          model: { providerId: 'provider-ref', modelId: 'model-ref' },
        }),
      }),
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      agent: { id: 'agent-id', workspace_id: workspaceId },
    });
    expect(query.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        workspace_id: workspaceId,
        created_by: 'user-id',
        name: 'Support agent',
        memory_scope: 'conversation',
        autonomy_level: 'supervised',
        max_steps: 8,
      }),
    );
  });

  it('maps workspace policy denial to forbidden', async () => {
    query.single.mockResolvedValue({
      data: null,
      error: { code: '42501' },
    });
    const response = await POST(
      new Request('https://app.example.test/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          name: 'Support agent',
          instructions: 'Answer support questions.',
          model: { providerId: 'provider-ref', modelId: 'model-ref' },
        }),
      }),
    );

    expect(response.status).toBe(403);
  });
});

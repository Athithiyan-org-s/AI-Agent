import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, query, createSupabaseServerClient } = vi.hoisted(() => {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    order: vi.fn(),
    limit: vi.fn(),
    insert: vi.fn(),
    single: vi.fn(),
    maybeSingle: vi.fn(),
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
const agentId = '22222222-2222-4222-8222-222222222222';
const run = {
  id: '33333333-3333-4333-8333-333333333333',
  workspace_id: workspaceId,
  agent_id: agentId,
  created_by: 'user-id',
  idempotency_key: 'request-001',
  input: 'Summarize this.',
  status: 'queued',
};

describe('agent runs API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    query.select.mockReturnValue(query);
    query.eq.mockReturnValue(query);
    query.order.mockReturnValue(query);
    query.limit.mockResolvedValue({ data: [run], error: null });
    query.insert.mockReturnValue(query);
    query.single.mockResolvedValue({ data: run, error: null });
    query.maybeSingle.mockResolvedValue({ data: run, error: null });
    auth.getUser.mockResolvedValue({ data: { user: { id: 'user-id' } } });
  });

  it('requires authentication', async () => {
    auth.getUser.mockResolvedValue({ data: { user: null } });
    const response = await GET(
      new Request('https://app.example.test/api/agent-runs?workspaceId=' + workspaceId),
    );
    expect(response.status).toBe(401);
  });

  it('validates workspace and limit before querying', async () => {
    const response = await GET(
      new Request('https://app.example.test/api/agent-runs?workspaceId=invalid&limit=1000'),
    );
    expect(response.status).toBe(400);
    expect(query.select).not.toHaveBeenCalled();
  });

  it('lists runs for a workspace through RLS', async () => {
    const response = await GET(
      new Request('https://app.example.test/api/agent-runs?workspaceId=' + workspaceId),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ runs: [run] });
    expect(query.eq).toHaveBeenCalledWith('workspace_id', workspaceId);
  });

  it('creates a queued run with the authenticated user as creator', async () => {
    const response = await POST(
      new Request('https://app.example.test/api/agent-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          workspaceId,
          input: 'Summarize this.',
          idempotencyKey: 'request-001',
        }),
      }),
    );
    expect(response.status).toBe(202);
    expect(query.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        agent_id: agentId,
        workspace_id: workspaceId,
        created_by: 'user-id',
        idempotency_key: 'request-001',
        input: 'Summarize this.',
      }),
    );
  });

  it('reuses an idempotent request when its payload matches', async () => {
    query.single.mockResolvedValue({ data: null, error: { code: '23505' } });
    const response = await POST(
      new Request('https://app.example.test/api/agent-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId,
          workspaceId,
          input: 'Summarize this.',
          idempotencyKey: 'request-001',
        }),
      }),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ run, reused: true });
  });

  it('rejects malformed run input before writing', async () => {
    const response = await POST(
      new Request('https://app.example.test/api/agent-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId, workspaceId, input: ' ', idempotencyKey: '' }),
      }),
    );
    expect(response.status).toBe(400);
    expect(query.insert).not.toHaveBeenCalled();
  });
});

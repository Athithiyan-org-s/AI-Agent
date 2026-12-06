// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readPythonProfile, readPythonWorkspaces } from './python-core';

const id = '11111111-1111-4111-8111-111111111111';
const profile = {
  user_id: id,
  display_name: 'Test',
  avatar_path: null,
  preferences: {},
  updated_at: '2026-01-01T00:00:00Z',
};

describe('Python core profile bridge', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('forwards only the user token to the configured core origin', async () => {
    const transport = vi.fn(async () => Response.json({ profile }));
    vi.stubGlobal('fetch', transport);
    const result = await readPythonProfile('https://core.example', id, 'token');
    expect(await result.json()).toEqual({ profile });
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(transport).toHaveBeenCalledWith(
      new URL('https://core.example/v1/profile'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer token' },
        cache: 'no-store',
        redirect: 'error',
      }),
    );
  });

  it('rejects an insecure remote origin before forwarding credentials', async () => {
    const transport = vi.fn();
    vi.stubGlobal('fetch', transport);
    expect(
      (await readPythonProfile('http://core.example', id, 'token')).status,
    ).toBe(503);
    expect(transport).not.toHaveBeenCalled();
  });

  it('rejects another user and malformed upstream data', async () => {
    const transport = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          profile: {
            ...profile,
            user_id: '22222222-2222-4222-8222-222222222222',
          },
        }),
      )
      .mockResolvedValueOnce(Response.json({ profile: {} }));
    vi.stubGlobal('fetch', transport);
    for (let attempt = 0; attempt < 2; attempt++) {
      expect(
        (await readPythonProfile('https://core.example', id, 'token')).status,
      ).toBe(502);
    }
  });

  it('fails closed without exposing upstream error details', async () => {
    const upstream = new Response('private upstream error', { status: 500 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(upstream));
    const result = await readPythonProfile('https://core.example', id, 'token');
    expect(result.status).toBe(503);
    expect(await result.json()).toEqual({ error: 'Profile fetch failed' });
  });
});

describe('Python core workspace bridge', () => {
  afterEach(() => vi.unstubAllGlobals());

  const membership = {
    workspace_id: id,
    role: 'owner',
    status: 'active',
    workspaces: {
      id,
      name: 'Personal',
      kind: 'personal',
      organization_id: null,
      created_at: '2026-01-01T00:00:00Z',
    },
  };

  it('preserves the workspace contract and forwards the session token', async () => {
    const body = { workspaces: [membership] };
    const transport = vi.fn(async () => Response.json(body));
    vi.stubGlobal('fetch', transport);
    const result = await readPythonWorkspaces('https://core.example', 'token');
    expect(await result.json()).toEqual(body);
    expect(transport).toHaveBeenCalledWith(
      new URL('https://core.example/v1/workspaces'),
      expect.objectContaining({
        headers: { Authorization: 'Bearer token' },
        redirect: 'error',
      }),
    );
  });

  it('rejects suspended, duplicated or inconsistent membership data', async () => {
    for (const rows of [
      [{ ...membership, status: 'suspended' }],
      [membership, membership],
      [{ ...membership, workspaces: { ...membership.workspaces, id: 'bad' } }],
    ]) {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(Response.json({ workspaces: rows })),
      );
      const response = await readPythonWorkspaces(
        'https://core.example',
        'token',
      );
      expect(response.status).toBe(502);
    }
  });
});

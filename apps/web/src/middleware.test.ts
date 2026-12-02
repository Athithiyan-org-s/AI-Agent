// @vitest-environment node

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { state, createServerClient } = vi.hoisted(() => {
  const state: { user: { id: string } | null } = { user: null };
  const createServerClient = vi.fn((_url, _key, options) => ({
    auth: {
      getUser: async () => {
        options.cookies.setAll([
          {
            name: 'sb-refresh-token',
            value: 'refreshed-session',
            options: { path: '/' },
          },
        ]);
        return { data: { user: state.user } };
      },
    },
  }));
  return { state, createServerClient };
});

vi.mock('@supabase/ssr', () => ({ createServerClient }));

import { middleware } from './middleware';

describe('authentication middleware redirects', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://supabase.example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
    state.user = null;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it('preserves refreshed cookies and validated invitation continuations', async () => {
    state.user = { id: 'user-id' };
    const request = new NextRequest(
      'https://app.example.test/login?next=%2Finvite%2Faccept%3Ftoken%3Dtest-token',
    );

    const response = await middleware(request);

    expect(response.headers.get('location')).toBe(
      'https://app.example.test/invite/accept?token=test-token',
    );
    expect(response.headers.get('set-cookie')).toContain(
      'sb-refresh-token=refreshed-session',
    );
  });

  it('preserves the protected route and query when sending signed-out users to login', async () => {
    const request = new NextRequest(
      'https://app.example.test/app/settings?tab=profile',
    );

    const response = await middleware(request);
    const location = new URL(response.headers.get('location')!);

    expect(location.pathname).toBe('/login');
    expect(location.searchParams.get('next')).toBe('/app/settings?tab=profile');
    expect(response.headers.get('set-cookie')).toContain(
      'sb-refresh-token=refreshed-session',
    );
  });
});

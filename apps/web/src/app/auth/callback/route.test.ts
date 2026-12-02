import { beforeEach, describe, expect, it, vi } from 'vitest';

const { auth, createSupabaseServerClient } = vi.hoisted(() => {
  const auth = {
    exchangeCodeForSession: vi.fn(),
    getUser: vi.fn(),
  };
  return {
    auth,
    createSupabaseServerClient: vi.fn(async () => ({ auth })),
  };
});

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import { GET } from './route';
import { safeNextPath } from '@/server/auth-redirect';

function locationOf(response: Response) {
  return response.headers.get('location') || '';
}

describe('authentication callback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.exchangeCodeForSession.mockResolvedValue({ error: null });
    auth.getUser.mockResolvedValue({
      data: { user: { email_confirmed_at: '2026-11-28T00:00:00.000Z' } },
    });
  });

  it('rejects callbacks without an authorization code', async () => {
    const response = await GET(
      new Request('https://app.example.test/auth/callback'),
    );
    expect(new URL(locationOf(response)).pathname).toBe('/auth/error');
    expect(new URL(locationOf(response)).searchParams.get('reason')).toBe(
      'missing',
    );
    expect(createSupabaseServerClient).not.toHaveBeenCalled();
  });

  it('sends failed code exchanges to the expired-link page', async () => {
    auth.exchangeCodeForSession.mockResolvedValueOnce({
      error: new Error('expired'),
    });
    const response = await GET(
      new Request('https://app.example.test/auth/callback?code=invalid'),
    );
    expect(new URL(locationOf(response)).searchParams.get('reason')).toBe(
      'expired',
    );
  });

  it('requires a confirmed email before showing the verified page', async () => {
    auth.getUser.mockResolvedValueOnce({
      data: { user: { email_confirmed_at: null } },
    });
    const response = await GET(
      new Request(
        'https://app.example.test/auth/callback?code=valid&next=%2Fauth%2Fverified',
      ),
    );
    expect(new URL(locationOf(response)).searchParams.get('reason')).toBe(
      'unverified',
    );
  });

  it('allows a confirmed account to continue to the verified page', async () => {
    const response = await GET(
      new Request(
        'https://app.example.test/auth/callback?code=valid&next=%2Fauth%2Fverified',
      ),
    );
    expect(new URL(locationOf(response)).pathname).toBe('/auth/verified');
    expect(auth.getUser).toHaveBeenCalledTimes(1);
  });

  it('preserves the validated continuation through email verification', async () => {
    const next = encodeURIComponent(
      '/auth/verified?next=%2Finvite%2Faccept%3Ftoken%3Dtest-token',
    );
    const response = await GET(
      new Request(
        `https://app.example.test/auth/callback?code=valid&next=${next}`,
      ),
    );
    const destination = new URL(locationOf(response));
    expect(destination.pathname).toBe('/auth/verified');
    expect(destination.searchParams.get('next')).toBe(
      '/invite/accept?token=test-token',
    );
  });

  it('falls back to the application when a callback asks for an external redirect', async () => {
    const response = await GET(
      new Request(
        'https://app.example.test/auth/callback?code=valid&next=https%3A%2F%2Fevil.example',
      ),
    );
    expect(new URL(locationOf(response)).pathname).toBe('/app');
  });
});

describe('safe authentication continuation paths', () => {
  it('preserves local paths and their query strings', () => {
    expect(safeNextPath('/app/profile?tab=security')).toBe(
      '/app/profile?tab=security',
    );
    expect(safeNextPath('/invite/accept?token=invite-token')).toBe(
      '/invite/accept?token=invite-token',
    );
    expect(safeNextPath('/reset-password')).toBe('/reset-password');
  });

  it('blocks external, protocol-relative, backslash, and control-character redirects', () => {
    expect(safeNextPath('https://evil.example')).toBe('/app');
    expect(safeNextPath('//evil.example')).toBe('/app');
    expect(safeNextPath('/.//evil.example')).toBe('/app');
    expect(safeNextPath('/\\evil.example')).toBe('/app');
    expect(safeNextPath('/app\nLocation: https://evil.example')).toBe('/app');
    expect(safeNextPath(null)).toBe('/app');
  });
});

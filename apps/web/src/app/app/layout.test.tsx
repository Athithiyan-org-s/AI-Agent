import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getUser, createSupabaseServerClient, redirect } = vi.hoisted(() => ({
  getUser: vi.fn(),
  createSupabaseServerClient: vi.fn(),
  redirect: vi.fn((destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  }),
}));

vi.mock('next/navigation', () => ({ redirect }));
vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient }));

import AppLayout from './layout';

describe('protected application layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createSupabaseServerClient.mockResolvedValue({ auth: { getUser } });
  });

  it('redirects unauthenticated sessions to sign in', async () => {
    getUser.mockResolvedValueOnce({ data: { user: null } });
    await expect(AppLayout({ children: 'protected content' })).rejects.toThrow(
      'NEXT_REDIRECT:/login',
    );
  });

  it('blocks authenticated sessions whose email is not confirmed', async () => {
    getUser.mockResolvedValueOnce({
      data: { user: { id: 'user-1', email_confirmed_at: null } },
    });
    await expect(AppLayout({ children: 'protected content' })).rejects.toThrow(
      'NEXT_REDIRECT:/auth/error?reason=unverified',
    );
  });

  it('renders protected content for a confirmed account', async () => {
    getUser.mockResolvedValueOnce({
      data: {
        user: { id: 'user-1', email_confirmed_at: '2026-11-28T00:00:00.000Z' },
      },
    });
    await expect(
      AppLayout({ children: 'protected content' }),
    ).resolves.toBeTruthy();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import Dashboard from './page';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { cookies } from 'next/headers';

vi.mock('@/server/supabase/server', () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));

describe('dashboard read resilience', () => {
  it('shows a partial-data alert when profile or workspace reads fail', async () => {
    const profileQuery = { select: vi.fn(() => profileQuery), eq: vi.fn(() => profileQuery), maybeSingle: vi.fn().mockResolvedValue({ data: null, error: new Error('profile query failed') }) };
    const membershipQuery = { select: vi.fn(() => membershipQuery), eq: vi.fn(() => membershipQuery), data: [{ workspace_id: 'ws-1', role: 'member' }], error: null };
    membershipQuery.eq.mockImplementationOnce(() => membershipQuery).mockImplementationOnce(() => Promise.resolve({ data: membershipQuery.data, error: membershipQuery.error }));
    const workspaceQuery = { select: vi.fn(() => workspaceQuery), in: vi.fn().mockResolvedValue({ data: null, error: new Error('workspace query failed') }) };
    const supabase = {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'user-1', email: 'person@example.com', email_confirmed_at: '2026-01-01' } } }) },
      from: vi.fn((table: string) => table === 'profiles' ? profileQuery : table === 'workspace_members' ? membershipQuery : workspaceQuery),
    };
    vi.mocked(createSupabaseServerClient).mockResolvedValue(supabase as never);
    vi.mocked(cookies).mockResolvedValue({ get: vi.fn(() => ({ value: 'ws-1' })) } as never);

    render(await Dashboard());
    expect(screen.getByRole('alert')).toHaveTextContent('Some dashboard details could not be loaded.');
    expect(screen.getByRole('link', { name: 'Refresh dashboard' })).toHaveAttribute('href', '/app');
    expect(screen.getByRole('heading', { name: 'Welcome back, person' })).toBeTruthy();
  });
});

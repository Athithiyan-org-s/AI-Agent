import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Team from './page';

describe('workspace team UX states', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal('confirm', vi.fn(() => true));
  });

  it('shows loading and empty states for members and invitations', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) }));
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading team');
    expect(await screen.findByText('No members are currently listed for this workspace.')).toBeTruthy();
    expect(screen.getByText('There are no pending invitations.')).toBeTruthy();
  });

  it('shows retry when the members request fails', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Permission denied' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText('Team could not be loaded.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No members are currently listed for this workspace.')).toBeTruthy();
  });
  it('keeps members available when invitations fail and retries invitations independently', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [{ user_id: 'user-12345678', role: 'member', status: 'active' }] }) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Invitation access denied' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText(/Member ID: user-1234/)).toBeTruthy();
    expect(await screen.findByText('Invitation access denied')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry invitations' }));
    expect(await screen.findByText('There are no pending invitations.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('clears stale invitation feedback when correcting the email and exposes labeled fields', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Email provider unavailable' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    const email = await screen.findByLabelText('Email');
    expect(email).toHaveAttribute('id', 'team-invite-email');
    expect(screen.getByLabelText('Role')).toHaveAttribute('id', 'team-invite-role');
    fireEvent.change(email, { target: { value: 'person@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create invitation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email provider unavailable');
    expect(screen.getByRole('heading', { name: 'Members' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    fireEvent.change(email, { target: { value: 'corrected@example.com' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('updates a member role and announces success', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [{ user_id: 'user-12345678', role: 'member', status: 'active' }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ member: { role: 'viewer' } }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    const roleSelect = await screen.findByLabelText('Role user-12345678');
    fireEvent.change(roleSelect, { target: { value: 'viewer' } });
    expect(await screen.findByText('Member role updated.')).toBeTruthy();
    expect(roleSelect).toHaveValue('viewer');
  });

  it('requires confirmation before member removal', async () => {
    const confirmMock = vi.fn(() => false);
    vi.stubGlobal('confirm', confirmMock);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [{ user_id: 'user-12345678', role: 'member', status: 'active' }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [] }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    await screen.findByText(/Member ID: user-1234/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(confirmMock).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('ignores stale team and invitation responses after switching workspaces', async () => {
    let resolveOldMembers!: (response: { ok: boolean; json: () => Promise<unknown> }) => void;
    let resolveOldInvitations!: (response: { ok: boolean; json: () => Promise<unknown> }) => void;
    const oldMembers = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => { resolveOldMembers = resolve; });
    const oldInvitations = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => { resolveOldInvitations = resolve; });
    const fetchMock = vi.fn()
      .mockReturnValueOnce(oldMembers)
      .mockReturnValueOnce(oldInvitations)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [{ user_id: 'new-member-1234', role: 'member', status: 'active' }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [{ id: 'new-invite', invited_email: 'new@example.com', role: 'member', expires_at: '2030-01-01' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(<Team params={Promise.resolve({ workspaceId: 'ws-old' })} />);
    rerender(<Team params={Promise.resolve({ workspaceId: 'ws-new' })} />);

    expect(await screen.findByText(/Member ID: new-member/)).toBeTruthy();
    expect(await screen.findByText('new@example.com')).toBeTruthy();

    resolveOldMembers({ ok: true, json: async () => ({ members: [{ user_id: 'old-member-1234', role: 'member', status: 'active' }] }) });
    resolveOldInvitations({ ok: true, json: async () => ({ invitations: [{ id: 'old-invite', invited_email: 'old@example.com', role: 'member', expires_at: '2030-01-01' }] }) });

    await waitFor(() => expect(screen.getByText(/Member ID: new-member/)).toBeTruthy());
    expect(screen.queryByText(/Member ID: old-member/)).toBeNull();
    expect(screen.queryByText('old@example.com')).toBeNull();
  });

  it('ignores stale team and invitation responses after switching workspaces', async () => {
    let resolveOldMembers!: (response: { ok: boolean; json: () => Promise<unknown> }) => void;
    let resolveOldInvitations!: (response: { ok: boolean; json: () => Promise<unknown> }) => void;
    const oldMembers = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => { resolveOldMembers = resolve; });
    const oldInvitations = new Promise<{ ok: boolean; json: () => Promise<unknown> }>((resolve) => { resolveOldInvitations = resolve; });
    const fetchMock = vi.fn()
      .mockReturnValueOnce(oldMembers)
      .mockReturnValueOnce(oldInvitations)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [{ user_id: 'new-member-1234', role: 'member', status: 'active' }] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ invitations: [{ id: 'new-invite', invited_email: 'new@example.com', role: 'member', expires_at: '2030-01-01' }] }) });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(<Team params={Promise.resolve({ workspaceId: 'ws-old' })} />);
    rerender(<Team params={Promise.resolve({ workspaceId: 'ws-new' })} />);

    expect(await screen.findByText(/Member ID: new-member/)).toBeTruthy();
    expect(await screen.findByText('new@example.com')).toBeTruthy();

    resolveOldMembers({ ok: true, json: async () => ({ members: [{ user_id: 'old-member-1234', role: 'member', status: 'active' }] }) });
    resolveOldInvitations({ ok: true, json: async () => ({ invitations: [{ id: 'old-invite', invited_email: 'old@example.com', role: 'member', expires_at: '2030-01-01' }] }) });

    await waitFor(() => expect(screen.getByText(/Member ID: new-member/)).toBeTruthy());
    expect(screen.queryByText(/Member ID: old-member/)).toBeNull();
    expect(screen.queryByText('old@example.com')).toBeNull();
  });

});

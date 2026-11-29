import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

});

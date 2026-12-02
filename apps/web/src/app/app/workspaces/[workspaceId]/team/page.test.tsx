import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Team from './page';

describe('workspace team UX states', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
  });

  it('shows loading and empty states for members and invitations', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ members: [] }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ invitations: [] }),
        }),
    );
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading team');
    expect(
      await screen.findByText(
        'No members are currently listed for this workspace.',
      ),
    ).toBeTruthy();
    expect(screen.getByText('There are no pending invitations.')).toBeTruthy();
  });

  it('shows retry when the members request fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Permission denied' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText('Team could not be loaded.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByText(
        'No members are currently listed for this workspace.',
      ),
    ).toBeTruthy();
  });
  it('keeps members available when invitations fail and retries invitations independently', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'user-12345678', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Invitation access denied' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText(/Member ID: user-123/)).toBeTruthy();
    expect(await screen.findByText('Invitation access denied')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry invitations' }));
    expect(
      await screen.findByText('There are no pending invitations.'),
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('clears stale invitation feedback when correcting the email and exposes labeled fields', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Email provider unavailable' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    const email = await screen.findByLabelText('Email');
    expect(email).toHaveAttribute('id', 'team-invite-email');
    expect(screen.getByLabelText('Role')).toHaveAttribute(
      'id',
      'team-invite-role',
    );
    fireEvent.change(email, { target: { value: 'person@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create invitation' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email provider unavailable',
    );
    expect(screen.getByRole('heading', { name: 'Members' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    fireEvent.change(email, { target: { value: 'corrected@example.com' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('updates a member role and announces success', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'user-12345678', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ member: { role: 'viewer' } }),
      });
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
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'user-12345678', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    await screen.findByText(/Member ID: user-123/);
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(confirmMock).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('ignores stale team and invitation responses after switching workspaces', async () => {
    let resolveOldMembers!: (response: {
      ok: boolean;
      json: () => Promise<unknown>;
    }) => void;
    let resolveOldInvitations!: (response: {
      ok: boolean;
      json: () => Promise<unknown>;
    }) => void;
    const oldMembers = new Promise<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>((resolve) => {
      resolveOldMembers = resolve;
    });
    const oldInvitations = new Promise<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>((resolve) => {
      resolveOldInvitations = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(oldMembers)
      .mockReturnValueOnce(oldInvitations)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'new-member-1234', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          invitations: [
            {
              id: 'new-invite',
              invited_email: 'new@example.com',
              role: 'member',
              expires_at: '2030-01-01',
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(
      <Team params={Promise.resolve({ workspaceId: 'ws-old' })} />,
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    rerender(<Team params={Promise.resolve({ workspaceId: 'ws-new' })} />);

    expect(await screen.findByText(/Member ID: new-memb/)).toBeTruthy();
    expect(await screen.findByText('new@example.com')).toBeTruthy();

    resolveOldMembers({
      ok: true,
      json: async () => ({
        members: [
          { user_id: 'old-member-1234', role: 'member', status: 'active' },
        ],
      }),
    });
    resolveOldInvitations({
      ok: true,
      json: async () => ({
        invitations: [
          {
            id: 'old-invite',
            invited_email: 'old@example.com',
            role: 'member',
            expires_at: '2030-01-01',
          },
        ],
      }),
    });

    await waitFor(() =>
      expect(screen.getByText(/Member ID: new-member/)).toBeTruthy(),
    );
    expect(screen.queryByText(/Member ID: old-member/)).toBeNull();
      expect(screen.getByText(/Member ID: new-memb/)).toBeTruthy(),
    );
    expect(screen.queryByText(/Member ID: old-memb/)).toBeNull();
    expect(screen.queryByText('old@example.com')).toBeNull();
  });

  it('ignores a role mutation response and feedback after switching workspaces', async () => {
    let resolveRole!: (response: {
      ok: boolean;
      json: () => Promise<unknown>;
    }) => void;
    const roleResponse = new Promise<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>((resolve) => {
      resolveRole = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'old-user-1234', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockReturnValueOnce(roleResponse)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'new-user-1234', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(
      <Team params={Promise.resolve({ workspaceId: 'ws-old' })} />,
    );
    const oldRole = await screen.findByLabelText('Role old-user-1234');
    fireEvent.change(oldRole, { target: { value: 'viewer' } });
    rerender(<Team params={Promise.resolve({ workspaceId: 'ws-new' })} />);
    expect(await screen.findByLabelText('Role new-user-1234')).toHaveValue(
      'member',
    );
    resolveRole({
      ok: true,
      json: async () => ({ member: { role: 'viewer' } }),
    });
    await waitFor(() =>
      expect(screen.queryByText('Member role updated.')).toBeNull(),
    );
    expect(screen.queryByLabelText('Role old-user-1234')).toBeNull();
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/workspaces/ws-old/members',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('announces invitation creation and retains the new invitation', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          delivery: 'sent',
          invitation: {
            id: 'invite-new',
            invited_email: 'new@example.com',
            role: 'member',
            expires_at: '2030-01-01',
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    fireEvent.change(await screen.findByLabelText('Email'), {
      target: { value: 'new@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create invitation' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Invitation email sent successfully.',
    );
    expect(await screen.findByText('new@example.com')).toBeTruthy();
  });

  it('removes a member only after confirmation and announces completion', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          members: [
            { user_id: 'remove-user-1234', role: 'member', status: 'active' },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText(/Member ID: remove-u/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Member removed.',
    );
    expect(screen.queryByText(/Member ID: remove-u/)).toBeNull();
  });

  it('revokes an invitation after confirmation and announces completion', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          invitations: [
            {
              id: 'invite-1',
              invited_email: 'revoke@example.com',
              role: 'member',
              expires_at: '2030-01-01',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText('revoke@example.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Revoke' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Invitation revoked.',
    );
    expect(screen.queryByText('revoke@example.com')).toBeNull();
  });

  it('resends an invitation and updates expiry feedback', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          invitations: [
            {
              id: 'invite-1',
              invited_email: 'resend@example.com',
              role: 'member',
              expires_at: '2030-01-01',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ delivery: 'sent', expiresAt: '2031-01-01' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(await screen.findByText('resend@example.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Resend' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Invitation email resent successfully.',
    );
    expect(screen.getByText(/Expires/)).toBeTruthy();
  });

  it('prevents duplicate invitation submissions in the same event window', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ members: [] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ invitations: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          delivery: 'sent',
          invitation: {
            id: 'invite-one',
            invited_email: 'single@example.com',
            role: 'member',
            expires_at: '2030-01-01',
          },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Team params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    fireEvent.change(await screen.findByLabelText('Email'), {
      target: { value: 'single@example.com' },
    });
    const submit = screen.getByRole('button', { name: 'Create invitation' });
    fireEvent.click(submit);
    fireEvent.click(submit);
    await screen.findByText('single@example.com');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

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
});

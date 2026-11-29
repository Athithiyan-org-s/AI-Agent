import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import WorkspaceSettings from './page';

describe('workspace settings UX states', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows loading and retry states on fetch failure', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ workspace: { id: 'ws-1', name: 'Personal', kind: 'personal' } }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading workspace settings');
    expect(await screen.findByText('Settings could not be loaded.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByLabelText('Workspace name')).toHaveValue('Personal');
  });

  it('shows success feedback after saving settings', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ workspace: { id: 'ws-1', name: 'Personal', kind: 'personal' } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    render(<WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    await screen.findByLabelText('Workspace name');
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Workspace settings saved');
    expect(fetchMock).toHaveBeenCalledWith('/api/workspaces/ws-1', expect.objectContaining({ method: 'PATCH' }));
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('clears stale feedback on edit and associates slug guidance', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ workspace: { id: 'ws-1', name: 'Org', kind: 'organization' }, organization: { name: 'Org', slug: 'org' } }) })
      .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Save failed' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />);
    const slugInput = await screen.findByLabelText('Organization slug');
    expect(slugInput).toHaveAttribute('aria-describedby', 'organization-slug-help');
    expect(screen.getByText('Use 2–80 lowercase letters, numbers, and single hyphens.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
    fireEvent.change(screen.getByLabelText('Workspace name'), { target: { value: 'Updated' } });
    expect(screen.queryByRole('alert')).toBeNull();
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

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WorkspaceSelector } from './workspace-selector';

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

describe('workspace selector', () => {
  beforeEach(() => {
    refresh.mockClear();
    vi.stubGlobal('fetch', vi.fn().mockImplementation((url, options) => {
      if (options?.method === 'POST') return Promise.resolve({ ok: true, json: async () => ({ activeWorkspaceId: 'org-2' }) });
      return Promise.resolve({ ok: true, json: async () => url === '/api/workspaces' ? { workspaces: [
        { workspace_id: 'personal-1', role: 'owner', workspaces: { name: 'Personal', kind: 'personal' } },
        { workspace_id: 'org-2', role: 'member', workspaces: { name: 'Acme', kind: 'organization' } },
      ] } : { activeWorkspaceId: 'personal-1' } });
    }));
  });
  it('lists memberships and switches using the authorized endpoint', async () => {
    render(<WorkspaceSelector />);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Personal · Personal' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Active workspace'), { target: { value: 'org-2' } });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetch).toHaveBeenCalledWith('/api/workspaces/active', expect.objectContaining({ method: 'POST' }));
  });
  it('shows a loading error instead of exposing an unverified selection', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: 'Denied' }) }));
    render(<WorkspaceSelector />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(true);
  });
});

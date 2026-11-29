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
  it('does not accept an unconfirmed workspace switch response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation((url, options) => Promise.resolve(
      options?.method === 'POST'
        ? { ok: true, json: async () => ({ activeWorkspaceId: 'unexpected-id' }) }
        : { ok: true, json: async () => url === '/api/workspaces'
          ? { workspaces: [
            { workspace_id: 'personal-1', role: 'owner', workspaces: { name: 'Personal', kind: 'personal' } },
            { workspace_id: 'org-2', role: 'member', workspaces: { name: 'Acme', kind: 'organization' } },
          ] }
          : { activeWorkspaceId: 'personal-1' } },
    )));
    render(<WorkspaceSelector />);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Acme' })).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Active workspace'), { target: { value: 'org-2' } });
    await waitFor(() => expect(screen.getByRole('status').textContent).toMatch(/not confirmed/i));
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('personal-1');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('keeps memberships selectable when active-workspace lookup fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(url => Promise.resolve(
      url === '/api/workspaces'
        ? { ok: true, json: async () => ({ workspaces: [{ workspace_id: 'personal-1', role: 'owner', workspaces: { name: 'Personal', kind: 'personal' } }] }) 
        : { ok: false, json: async () => ({ error: 'Active lookup unavailable' }) },
    )));
    render(<WorkspaceSelector />);
    await waitFor(() => expect(screen.getByRole('option', { name: 'Personal · Personal' })).toBeTruthy());
    expect(screen.getByRole('status').textContent).toMatch(/using the first available workspace/i);
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(false);
  });

  it('shows a loading error and provides a retry when membership loading fails', async () => {
    let fail = true;
    vi.stubGlobal('fetch', vi.fn().mockImplementation(url => Promise.resolve(
      url === '/api/workspaces'
        ? { ok: !fail, json: async () => fail ? ({ error: 'Denied' }) : ({ workspaces: [{ workspace_id: 'personal-1', role: 'owner', workspaces: { name: 'Personal', kind: 'personal' } }] }) 
        : { ok: true, json: async () => ({ activeWorkspaceId: 'personal-1' }) },
    )));
    render(<WorkspaceSelector />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Denied'));
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(true);
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry workspace loading' }));
    await waitFor(() => expect(screen.getByRole('option', { name: 'Personal · Personal' })).toBeTruthy());
    expect((screen.getByRole('combobox') as HTMLSelectElement).disabled).toBe(false);
  });
});

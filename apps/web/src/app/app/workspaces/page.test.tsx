import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Workspaces from './page';

describe('workspace page UX states', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows a loading state and an honest empty state', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ workspaces: [] }) }));
    render(<Workspaces />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading workspaces');
    expect(await screen.findByText('No workspaces found')).toBeTruthy();
  });

  it('allows retry after list fetch fails', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('Connection failed'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ workspaces: [{ workspace_id: 'ws-1', role: 'owner', workspaces: { name: 'Personal', kind: 'personal' } }] }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Workspaces />);
    expect(await screen.findByText('Workspace list could not be loaded.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Personal')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('prevents repeated organization creation while request is pending', async () => {
    let resolveRequest: ((value: { ok: boolean; json: () => Promise<object> }) => void) | undefined;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ workspaces: [] }) })
      .mockImplementationOnce(() => new Promise((resolve) => { resolveRequest = resolve; }));
    vi.stubGlobal('fetch', fetchMock);
    render(<Workspaces />);
    await screen.findByText('No workspaces found');
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'Acme' } });
    fireEvent.change(screen.getByLabelText('Slug'), { target: { value: 'acme' } });
    fireEvent.change(screen.getByLabelText('Workspace name'), { target: { value: 'Main' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create organization' }));
    expect(await screen.findByRole('button', { name: 'Creating…' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    resolveRequest?.({ ok: false, json: async () => ({ error: 'Test complete' }) });
  });
});

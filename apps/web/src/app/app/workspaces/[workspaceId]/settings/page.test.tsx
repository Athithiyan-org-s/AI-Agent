import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import WorkspaceSettings from './page';

describe('workspace settings UX states', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows loading and retry states on fetch failure', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('Temporary failure'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-1', name: 'Personal', kind: 'personal' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Loading workspace settings',
    );
    expect(
      await screen.findByText('Settings could not be loaded.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByLabelText('Workspace name')).toHaveValue(
      'Personal',
    );
  });

  it('clears stale feedback on edit and associates slug guidance', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-1', name: 'Org', kind: 'organization' },
          organization: { name: 'Org', slug: 'org' },
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Save failed' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />,
    );
    const slugInput = await screen.findByLabelText('Organization slug');
    expect(slugInput).toHaveAttribute(
      'aria-describedby',
      'organization-slug-help',
    );
    expect(
      screen.getByText(
        'Use 2–80 lowercase letters, numbers, and single hyphens.',
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Save failed');
    fireEvent.change(screen.getByLabelText('Workspace name'), {
      target: { value: 'Updated' },
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows success feedback after saving settings', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-1', name: 'Personal', kind: 'personal' },
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />,
    );
    await screen.findByLabelText('Workspace name');
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Workspace settings saved',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/workspaces/ws-1',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
  it('discards pending save feedback when the workspace route changes', async () => {
    let resolveSave!: (response: {
      ok: boolean;
      json: () => Promise<unknown>;
    }) => void;
    const save = new Promise<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>((resolve) => {
      resolveSave = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-1', name: 'First', kind: 'personal' },
        }),
      })
      .mockReturnValueOnce(save)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-2', name: 'Second', kind: 'personal' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />,
    );
    await screen.findByDisplayValue('First');
    fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/workspaces/ws-1',
      expect.objectContaining({ method: 'PATCH' }),
    );
    rerender(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-2' })} />,
    );
    await screen.findByDisplayValue('Second');
    await act(async () => {
      resolveSave({ ok: false, json: async () => ({ error: 'Old failure' }) });
    });
    expect(screen.queryByText('Old failure')).toBeNull();
    expect(screen.getByRole('button', { name: 'Save settings' })).toBeEnabled();
  });

  it('ignores a stale workspace settings response after the route changes', async () => {
    let resolveFirst!: (response: {
      ok: boolean;
      json: () => Promise<unknown>;
    }) => void;
    const firstRequest = new Promise<{
      ok: boolean;
      json: () => Promise<unknown>;
    }>((resolve) => {
      resolveFirst = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          workspace: { id: 'ws-2', name: 'Second workspace', kind: 'personal' },
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-1' })} />,
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/workspaces/ws-1'),
    );
    rerender(
      <WorkspaceSettings params={Promise.resolve({ workspaceId: 'ws-2' })} />,
    );

    await screen.findByDisplayValue('Second workspace');
    resolveFirst({
      ok: true,
      json: async () => ({
        workspace: { id: 'ws-1', name: 'First workspace', kind: 'personal' },
      }),
    });

    await waitFor(() =>
      expect(screen.getByLabelText('Workspace name')).toHaveValue(
        'Second workspace',
      ),
    );
    expect(screen.queryByDisplayValue('First workspace')).toBeNull();
  });
});

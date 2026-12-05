import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Workspaces from './page';

const membership = {
  workspace_id: 'ws-1',
  role: 'owner',
  workspaces: { name: 'Personal', kind: 'personal' },
};
const response = (ok: boolean, body: object) => ({
  ok,
  json: async () => body,
});

describe('workspace page UX states', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('shows loading and an honest empty state', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation((url: string) =>
          Promise.resolve(
            url === '/api/workspaces/active'
              ? response(true, { activeWorkspaceId: null })
              : response(true, { workspaces: [] }),
          ),
        ),
    );
    render(<Workspaces />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading workspaces');
    expect(await screen.findByText('No workspaces found')).toBeTruthy();
  });

  it('marks the active workspace and disables switching to it', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation((url: string) =>
          Promise.resolve(
            url === '/api/workspaces/active'
              ? response(true, { activeWorkspaceId: 'ws-1' })
              : response(true, { workspaces: [membership] }),
          ),
        ),
    );
    render(<Workspaces />);
    expect(await screen.findByText('Personal')).toBeTruthy();
    expect(screen.getByLabelText('Current active workspace')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Current' })).toBeDisabled();
  });

  it('allows retry after list fetch fails', async () => {
    let listAttempts = 0;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/workspaces/active')
        return Promise.resolve(response(true, { activeWorkspaceId: 'ws-1' }));
      listAttempts += 1;
      return listAttempts === 1
        ? Promise.reject(new Error('Connection failed'))
        : Promise.resolve(response(true, { workspaces: [membership] }));
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<Workspaces />);
    expect(
      await screen.findByText('Workspace list could not be loaded.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Personal')).toBeTruthy();
    expect(listAttempts).toBe(2);
  });

  it('shows switch errors and unlocks actions after failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string, options?: RequestInit) => {
        if (url === '/api/workspaces/active' && !options?.method)
          return Promise.resolve(response(true, { activeWorkspaceId: 'ws-1' }));
        if (url === '/api/workspaces')
          return Promise.resolve(
            response(true, {
              workspaces: [
                membership,
                {
                  ...membership,
                  workspace_id: 'ws-2',
                  workspaces: { name: 'Second', kind: 'organization' },
                },
              ],
            }),
          );
        return Promise.resolve(response(false, { error: 'Permission denied' }));
      }),
    );
    render(<Workspaces />);
    fireEvent.click(await screen.findByRole('button', { name: 'Switch' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Permission denied',
    );
    expect(screen.getByRole('button', { name: 'Switch' })).toBeEnabled();
  });

  it('prevents repeated organization creation while request is pending', async () => {
    let resolveRequest:
      | ((value: { ok: boolean; json: () => Promise<object> }) => void)
      | undefined;
    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/workspaces/active')
        return Promise.resolve(response(true, { activeWorkspaceId: null }));
      if (fetchMock.mock.calls.length === 1)
        return Promise.resolve(response(true, { workspaces: [] }));
      return new Promise((resolve) => {
        resolveRequest = resolve;
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<Workspaces />);
    await screen.findByText('No workspaces found');
    fireEvent.change(screen.getByLabelText('Organization name'), {
      target: { value: 'Acme' },
    });
    fireEvent.change(screen.getByLabelText('Slug'), {
      target: { value: 'acme' },
    });
    fireEvent.change(screen.getByLabelText('Workspace name'), {
      target: { value: 'Main' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Create organization' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Creating…' }),
    ).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    resolveRequest?.(response(false, { error: 'Test complete' }));
  });
});

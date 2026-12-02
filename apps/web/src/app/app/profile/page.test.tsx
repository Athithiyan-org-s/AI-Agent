import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Profile from './page';

describe('profile page UX states', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading feedback before profile data arrives', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    render(<Profile />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading profile');
  });

  it('allows retry after profile load failure', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          profile: { display_name: 'Demo', preferences: {} },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ signedUrl: '' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Profile />);
    expect(
      await screen.findByText('Profile could not be loaded.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByLabelText('Display name')).toHaveValue('Demo');
  });

  it('validates preferences as a JSON object before submitting', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          profile: { display_name: 'Demo', preferences: {} },
        }),
      }),
    );
    render(<Profile />);
    const prefs = await screen.findByLabelText('Preferences JSON');
    fireEvent.change(prefs, { target: { value: '[]' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Preferences must be a JSON object',
    );
  });

  it('formats preferences JSON and clears prior validation feedback', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          profile: { display_name: 'Demo', preferences: {} },
        }),
      }),
    );
    render(<Profile />);
    const prefs = await screen.findByLabelText('Preferences JSON');
    fireEvent.change(prefs, { target: { value: '[]' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Preferences must be a JSON object',
    );
    fireEvent.change(prefs, {
      target: { value: '{"theme":"dark","nested":{"enabled":true}}' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Format JSON' }));
    expect(prefs).toHaveValue(
      JSON.stringify({ theme: 'dark', nested: { enabled: true } }, null, 2),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preferences formatted',
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not remove avatar when the confirmation is declined', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          profile: {
            display_name: 'Demo',
            preferences: {},
            avatar_path: 'avatar-path',
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ signedUrl: 'https://example.test/avatar' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false),
    );
    render(<Profile />);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Remove avatar' }),
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Remove avatar' })).toBeEnabled();
  });

  it('reports upload success when preview refresh returns invalid JSON', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          profile: { display_name: 'Demo', preferences: {} },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ signedUrl: '' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ avatarPath: 'new-avatar' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        },
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<Profile />);
    const upload = await screen.findByLabelText('Upload avatar');
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    fireEvent.change(upload, { target: { files: [file] } });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Avatar uploaded, but its preview could not be refreshed',
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('A profile avatar is currently set.')).toBeTruthy();
  });

  it('shows an avatar placeholder when signed preview fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            profile: {
              display_name: 'Demo',
              preferences: {},
              avatar_path: 'avatar-path',
            },
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ signedUrl: 'https://example.test/avatar' }),
        }),
    );
    render(<Profile />);
    const preview = await screen.findByAltText('Profile avatar preview');
    fireEvent.error(preview);
    expect(
      await screen.findByLabelText('Avatar preview unavailable'),
    ).toBeTruthy();
  });

  it('shows success feedback after profile save', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          profile: { display_name: 'Demo', preferences: {} },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ signedUrl: '' }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Profile />);
    await screen.findByLabelText('Display name');
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Profile saved',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/profile',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Profile from './page';

describe('profile page UX states', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows loading feedback before profile data arrives', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    render(<Profile />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading profile');
  });

  it('allows retry after profile load failure', async () => {
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('Network unavailable'))
      .mockResolvedValueOnce({ ok: true, json: async () => ({ profile: { display_name: 'Demo', preferences: {} } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ signedUrl: '' }) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Profile />);
    expect(await screen.findByText('Profile could not be loaded.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByLabelText('Display name')).toHaveValue('Demo');
  });

  it('validates preferences as a JSON object before submitting', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ profile: { display_name: 'Demo', preferences: {} } }) }));
    render(<Profile />);
    const prefs = await screen.findByLabelText('Preferences JSON');
    fireEvent.change(prefs, { target: { value: '[]' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Preferences must be a JSON object');
  });

  it('shows success feedback after profile save', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ profile: { display_name: 'Demo', preferences: {} } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ signedUrl: '' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal('fetch', fetchMock);
    render(<Profile />);
    await screen.findByLabelText('Display name');
    fireEvent.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Profile saved');
    expect(fetchMock).toHaveBeenCalledWith('/api/profile', expect.objectContaining({ method: 'PATCH' }));
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { auth, createSupabaseBrowserClient } = vi.hoisted(() => {
  const auth = {
    resetPasswordForEmail: vi.fn(),
    getSession: vi.fn(),
    updateUser: vi.fn(),
  };
  return { auth, createSupabaseBrowserClient: vi.fn(() => ({ auth })) };
});

vi.mock('@/server/supabase/browser', () => ({ createSupabaseBrowserClient }));

import ForgotPassword from '../forgot-password/page';
import ResetPassword from '../reset-password/page';

afterEach(() => vi.clearAllMocks());

describe('password recovery request', () => {
  it('sends a recovery link to the in-app callback with a generic response', async () => {
    const user = userEvent.setup();
    auth.resetPasswordForEmail.mockResolvedValueOnce({ error: null });
    render(<ForgotPassword />);

    await user.type(screen.getByLabelText(/email/i), ' User@Example.Test ');
    await user.click(
      screen.getByRole('button', { name: /send recovery email/i }),
    );

    await waitFor(() =>
      expect(auth.resetPasswordForEmail).toHaveBeenCalledTimes(1),
    );
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
      'user@example.test',
      {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      },
    );
    expect(screen.getByRole('status').textContent).toMatch(
      /if the account exists/i,
    );
  });
});

describe('password recovery completion', () => {
  it('does not update a password when the recovery session has expired', async () => {
    const user = userEvent.setup();
    auth.getSession.mockResolvedValueOnce({ data: { session: null } });
    render(<ResetPassword />);

    await user.type(
      screen.getAllByLabelText(/password/i)[0],
      'NewPassword123!',
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'NewPassword123!',
    );
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /recovery session expired/i,
    );
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it('updates the password only after an active recovery session is present', async () => {
    const user = userEvent.setup();
    auth.getSession.mockResolvedValueOnce({
      data: { session: { access_token: 'synthetic' } },
    });
    auth.updateUser.mockResolvedValueOnce({ error: null });
    render(<ResetPassword />);

    await user.type(
      screen.getAllByLabelText(/password/i)[0],
      'NewPassword123!',
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'NewPassword123!',
    );
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() =>
      expect(auth.updateUser).toHaveBeenCalledWith({
        password: 'NewPassword123!',
      }),
    );
    expect(screen.getByRole('status').textContent).toMatch(
      /password changed successfully/i,
    );
  });

  it('rejects mismatched passwords before creating a client', async () => {
    const user = userEvent.setup();
    render(<ResetPassword />);

    await user.type(
      screen.getAllByLabelText(/password/i)[0],
      'NewPassword123!',
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'OtherPassword123!',
    );
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(screen.getByRole('alert').textContent).toMatch(
      /passwords do not match/i,
    );
    expect(createSupabaseBrowserClient).not.toHaveBeenCalled();
  });
});

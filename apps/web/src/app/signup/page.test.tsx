import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { auth, createSupabaseBrowserClient } = vi.hoisted(() => {
  const auth = { signUp: vi.fn(), resend: vi.fn() };
  return { auth, createSupabaseBrowserClient: vi.fn(() => ({ auth })) };
});

vi.mock('@/server/supabase/browser', () => ({ createSupabaseBrowserClient }));

import Signup from './page';

afterEach(() => vi.clearAllMocks());

describe('signup form', () => {
  it('submits normalized identity and a verification callback URL', async () => {
    const user = userEvent.setup();
    auth.signUp.mockResolvedValueOnce({ data: { session: null }, error: null });
    render(<Signup />);

    await user.type(screen.getByLabelText(/full name/i), 'Test Person');
    await user.type(
      screen.getByLabelText(/email/i),
      '  NEW.USER@EXAMPLE.TEST ',
    );
    await user.type(screen.getAllByLabelText(/password/i)[0], 'PassWord123!!');
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'PassWord123!!',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(auth.signUp).toHaveBeenCalledTimes(1));
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'new.user@example.test',
      password: 'PassWord123!!',
      options: {
        data: { display_name: 'Test Person' },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/verified`,
      },
    });
    expect(screen.getByRole('status').textContent).toMatch(/check your inbox/i);
  });

  it('prevents a mismatch before contacting Supabase', async () => {
    const user = userEvent.setup();
    render(<Signup />);

    await user.type(screen.getByLabelText(/full name/i), 'Test Person');
    await user.type(screen.getByLabelText(/email/i), 'new.user@example.test');
    await user.type(screen.getAllByLabelText(/password/i)[0], 'PassWord123!!');
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'Different123!!',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByRole('alert').textContent).toMatch(
      /passwords do not match/i,
    );
    expect(createSupabaseBrowserClient).not.toHaveBeenCalled();
  });

  it('offers verification resend after registration is submitted', async () => {
    const user = userEvent.setup();
    auth.signUp.mockResolvedValueOnce({ data: { session: null }, error: null });
    auth.resend.mockResolvedValueOnce({ error: null });
    render(<Signup />);

    await user.type(screen.getByLabelText(/full name/i), 'Test Person');
    await user.type(screen.getByLabelText(/email/i), 'new.user@example.test');
    await user.type(screen.getAllByLabelText(/password/i)[0], 'PassWord123!!');
    await user.type(
      screen.getByLabelText(/confirm password/i),
      'PassWord123!!',
    );
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    await user.click(
      await screen.findByRole('button', { name: /resend verification email/i }),
    );

    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'new.user@example.test',
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/auth/verified`,
      },
    });
    expect(screen.getByRole('status').textContent).toMatch(
      /new email was sent/i,
    );
  });
});

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const { token } = vi.hoisted(() => ({
  token: 'a-very-long-synthetic-invitation-token-1234567890',
}));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(`token=${token}`),
}));

import AcceptInvitation from './page';

describe('invitation acceptance page', () => {
  it('preserves the invitation token when directing a recipient to sign in', () => {
    render(<AcceptInvitation />);
    const signInLink = screen.getByRole('link', {
      name: /sign in to continue with this invitation/i,
    });
    const target = new URL(
      signInLink.getAttribute('href') || '',
      'https://app.example.test',
    );
    expect(target.pathname).toBe('/login');
    expect(target.searchParams.get('next')).toBe(
      `/invite/accept?token=${token}`,
    );
  });

  it('provides accept and decline actions for a valid invitation token', () => {
    render(<AcceptInvitation />);
    expect(
      (
        screen.getByRole('button', {
          name: /accept invitation/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    expect(
      (
        screen.getByRole('button', {
          name: /decline invitation/i,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });

  it('displays an actionable error when acceptance conflicts with an existing membership', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json(
          {
            error:
              'A membership already exists for this workspace. Contact a workspace administrator.',
            code: 'WORKSPACE_MEMBERSHIP_EXISTS',
          },
          { status: 409 },
        ),
      ),
    );
    try {
      render(<AcceptInvitation />);
      fireEvent.click(
        screen.getByRole('button', { name: /accept invitation/i }),
      );
      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toContain('Contact a workspace administrator.');
      expect(screen.queryByRole('status')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

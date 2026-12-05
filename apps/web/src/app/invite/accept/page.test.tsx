import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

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
});

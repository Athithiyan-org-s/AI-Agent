import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HelpPage from './page';

describe('workspace help', () => {
  it('links to implemented account and workspace controls', () => {
    render(<HelpPage />);
    expect(
      screen.getByRole('heading', { name: 'Get help with your workspace' }),
    ).toBeVisible();
    const links = [
      ['Edit your profile', '/app/profile'],
      ['Open account settings', '/app/account-settings'],
      ['Request a password reset', '/forgot-password'],
      ['Manage workspaces', '/app/workspaces'],
      ['Open team management', '/app/team'],
      ['Open workspace settings', '/app/settings'],
      ['Return to dashboard', '/app'],
    ];
    for (const [name, href] of links) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    }
    expect(screen.getByText(/no integrated support-ticket/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /submit/i })).toBeNull();
  });
});

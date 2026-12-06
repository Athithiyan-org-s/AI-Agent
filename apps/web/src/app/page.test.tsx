import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomePage from './page';
describe('home page', () => {
  it('renders product identity and development status', () => {
    render(<HomePage />);
    expect(
      screen.getByRole('heading', { name: /your ai stack/i }),
    ).toBeTruthy();
    expect(screen.getByText(/early development/i)).toBeTruthy();
  });
  it('keeps public account actions without the internal foundation card', () => {
    render(<HomePage />);
    for (const label of [
      'Platform foundation',
      'Authentication and workspaces',
      'Phase 04',
      'Supabase Auth',
      'Personal workspaces',
      'Organization teams',
    ]) {
      expect(screen.queryByText(label)).toBeNull();
    }
    expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute(
      'href',
      '/signup',
    );
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/signup',
    );
    for (const link of screen.getAllByRole('link', { name: 'Sign in' })) {
      expect(link).toHaveAttribute('href', '/login');
    }
  });
});

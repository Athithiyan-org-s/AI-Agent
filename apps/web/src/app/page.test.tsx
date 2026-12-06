import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomePage from './page';
describe('home page', () => {
  it('renders product identity and development status', () => {
    render(<HomePage />);
    const brand = screen.getByRole('link', { name: 'ThinkFrame home' });
    expect(brand).toHaveAttribute('href', '/');
    expect(brand).toHaveTextContent('ThinkFrame');
    expect(screen.getByText('Think beyond boundaries.')).toBeVisible();
    expect(brand.querySelector('.logo-mark')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(
      screen.getByRole('heading', { name: /your ai stack/i }),
    ).toBeTruthy();
    expect(screen.getByText(/early development/i)).toBeTruthy();
  });
});

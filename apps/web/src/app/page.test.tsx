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
});

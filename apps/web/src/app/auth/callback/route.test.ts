import { describe, expect, it } from 'vitest';
import { safeNextPath } from '@/server/auth-redirect';

describe('auth callback redirect validation', () => {
  it('allows app-local paths', () => {
    expect(safeNextPath('/app/profile')).toBe('/app/profile');
    expect(safeNextPath('/reset-password')).toBe('/reset-password');
  });
  it('blocks external and protocol-relative redirect paths', () => {
    expect(safeNextPath('https://example.com')).toBe('/app');
    expect(safeNextPath('//example.com')).toBe('/app');
    expect(safeNextPath('/\\example.com')).toBe('/app');
    expect(safeNextPath(null)).toBe('/app');
  });
});

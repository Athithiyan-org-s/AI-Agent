import { describe, expect, it, vi } from 'vitest';
import { getPublicEnv, validatePublicEnv } from './env';

describe('environment validation', () => {
  it('accepts optional empty configuration for build-time', () => {
    expect(validatePublicEnv({})).toEqual({});
  });

  it('rejects malformed URLs and names the variable', () => {
    expect(() => validatePublicEnv({ NEXT_PUBLIC_SUPABASE_URL: 'invalid' })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it('reads public configuration from explicit environment references', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://localhost:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'test-anon-key');
    expect(getPublicEnv()).toEqual({
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
      NEXT_PUBLIC_SUPABASE_URL: 'http://localhost:54321',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test-anon-key',
    });
    vi.unstubAllEnvs();
  });
});

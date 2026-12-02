import { describe, expect, it } from 'vitest';
import { GET } from './route';
describe('readiness endpoint', () => {
  it('returns 503 when public Supabase config is absent', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    expect(GET(new Request('http://localhost/api/ready')).status).toBe(503);
  });
});

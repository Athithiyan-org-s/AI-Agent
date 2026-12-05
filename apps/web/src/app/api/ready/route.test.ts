import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const request = () =>
  new Request('http://localhost/api/ready', {
    headers: { 'x-request-id': 'readiness-test' },
  });

describe('readiness endpoint', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.test');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public-test-key');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns 200 only after a successful bounded Data API probe', async () => {
    const response = await GET(request());
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-request-id')).toBe('readiness-test');
    expect(fetchMock).toHaveBeenCalledWith(
      new URL('https://example.test/rest/v1/'),
      expect.objectContaining({
        cache: 'no-store',
        redirect: 'error',
        headers: {
          apikey: 'public-test-key',
          Accept: 'application/openapi+json',
        },
        signal: expect.any(AbortSignal),
      }),
    );
    expect((await response.json()).data.checks.supabaseDataApi).toBe(true);
  });

  it.each([undefined, 'not-a-url', 'ftp://example.test'])(
    'fails safely without probing invalid URL %s',
    async (url) => {
      vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
      const response = await GET(request());
      expect(response.status).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('does not probe when the public key is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', undefined);
    expect((await GET(request())).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 403, 429, 500, 503])(
    'returns 503 when the upstream returns %s',
    async (status) => {
      fetchMock.mockResolvedValueOnce(
        new Response('private details', { status }),
      );
      const response = await GET(request());
      expect(response.status).toBe(503);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const body = await response.json();
      expect(body.error.code).toBe('NOT_READY');
      expect(JSON.stringify(body)).not.toContain('private details');
    },
  );

  it.each(['NetworkError', 'TimeoutError'])(
    'fails safely on %s',
    async (name) => {
      fetchMock.mockRejectedValueOnce(new DOMException('private details', name));
      const response = await GET(request());
      expect(response.status).toBe(503);
      expect(response.headers.get('x-request-id')).toBe('readiness-test');
      expect(JSON.stringify(await response.json())).not.toContain(
        'private details',
      );
    },
  );
});

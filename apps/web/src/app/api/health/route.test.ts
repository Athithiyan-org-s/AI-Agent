import { describe, expect, it } from 'vitest';
import { GET } from './route';
describe('health endpoint', () => {
  it('returns healthy status and request ID', async () => {
    const response = GET(
      new Request('http://localhost/api/health', {
        headers: { 'x-request-id': 'test-req' },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('x-request-id')).toBe('test-req');
    expect(await response.json()).toMatchObject({
      data: { status: 'healthy' },
      requestId: 'test-req',
    });
  });
});

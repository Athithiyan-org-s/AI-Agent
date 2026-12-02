import { describe, expect, it, vi } from 'vitest';
import { handleApiError } from './api';
describe('API error handling', () => {
  it('returns safe error envelope with correlation ID', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = handleApiError(
      new Request('http://localhost/api', {
        headers: { 'x-request-id': 'test-1' },
      }),
      new Error('private detail'),
    );
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred.',
        requestId: 'test-1',
      },
    });
  });
});

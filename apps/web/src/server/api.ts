import { jsonError } from '@ai-platform/shared';
import { requestIdFor } from './http';
import { log } from './logger';
export function handleApiError(r: Request, error: unknown) {
  const requestId = requestIdFor(r);
  log('error', 'API request failed', { requestId, error });
  return jsonError('INTERNAL_ERROR', 'An unexpected error occurred.', 500, {
    requestId,
  });
}

import { jsonSuccess } from '@ai-platform/shared';
import { requestIdFor } from '@/server/http';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  const requestId = requestIdFor(request);
  return jsonSuccess(
    { status: 'healthy', service: 'web', timestamp: new Date().toISOString() },
    { requestId },
  );
}

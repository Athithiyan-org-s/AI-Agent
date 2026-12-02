import { getPublicEnv } from '@/server/env';
import { jsonSuccess, jsonError } from '@ai-platform/shared';
import { requestIdFor } from '@/server/http';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  const id = requestIdFor(request),
    env = getPublicEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    return jsonError(
      'NOT_READY',
      'Required public Supabase configuration is missing.',
      503,
      { requestId: id },
    );
  return jsonSuccess(
    {
      status: 'ready',
      checks: { environment: true, supabaseConfiguration: true },
    },
    { requestId: id },
  );
}

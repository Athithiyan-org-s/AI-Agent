import { jsonError, jsonSuccess } from '@ai-platform/shared';
import { z } from 'zod';
import { getServerEnv } from '@/server/env.server';
import { requestIdFor } from '@/server/http';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { createSupabaseServerClient } from '@/server/supabase/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const querySchema = z.object({
  workspaceId: z.string().uuid(),
  from: z.string().datetime({ offset: true }),
  to: z.string().datetime({ offset: true }),
});

const reportSchema = querySchema.extend({
  attempts: z.number().int().nonnegative().safe(),
  settledAttempts: z.number().int().nonnegative().safe(),
  ambiguousAttempts: z.number().int().nonnegative().safe(),
  unknownCostAttempts: z.number().int().nonnegative().safe(),
  settledInputTokens: z.string().regex(/^\d+$/).max(40),
  settledOutputTokens: z.string().regex(/^\d+$/).max(40),
  settledTotalTokens: z.string().regex(/^\d+$/).max(40),
  inferenceEnabled: z.literal(false),
});

export async function GET(request: Request) {
  const requestId = requestIdFor(request);
  const error = (code: string, message: string, status: number) => {
    const response = jsonError(code, message, status, { requestId });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };
  try {
    if (!getServerEnv().AI_GATEWAY_USAGE_ENABLED) {
      return error('NOT_FOUND', 'Not found.', 404);
    }
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email_confirmed_at) {
      return error('UNAUTHORIZED', 'A verified account is required.', 401);
    }
    const params = new URL(request.url).searchParams;
    const query = querySchema.safeParse(Object.fromEntries(params));
    if (
      !query.success ||
      ['workspaceId', 'from', 'to'].some(
        (name) => params.getAll(name).length !== 1,
      )
    ) {
      return error('INVALID_QUERY', 'Invalid usage range.', 400);
    }
    const from = Date.parse(query.data.from);
    const to = Date.parse(query.data.to);
    if (
      !Number.isFinite(from) ||
      !Number.isFinite(to) ||
      to <= from ||
      to - from > 31 * 24 * 60 * 60 * 1000 ||
      to > Date.now() + 60_000
    ) {
      return error('INVALID_QUERY', 'Invalid usage range.', 400);
    }
    // Actor comes only from verified Auth; the invoker RPC checks active
    // owner/admin membership again. No arbitrary actor query is accepted.
    const { data, error: rpcError } = await createSupabaseAdminClient()
      .rpc('read_ai_workspace_usage', {
        p_workspace_id: query.data.workspaceId,
        p_user_id: user.id,
        p_from: query.data.from,
        p_to: query.data.to,
      })
      .abortSignal(AbortSignal.timeout(5000));
    if (rpcError?.code === '42501') {
      return error('FORBIDDEN', 'Usage access denied.', 403);
    }
    if (rpcError?.code === '22023') {
      return error('INVALID_QUERY', 'Invalid usage range.', 400);
    }
    if (rpcError || !data) {
      return error('UNAVAILABLE', 'Usage unavailable.', 503);
    }
    const report = reportSchema.parse(data);
    if (
      report.workspaceId !== query.data.workspaceId ||
      Date.parse(report.from) !== from ||
      Date.parse(report.to) !== to ||
      report.settledAttempts + report.ambiguousAttempts > report.attempts ||
      report.unknownCostAttempts > report.attempts
    ) {
      return error('UNAVAILABLE', 'Usage unavailable.', 503);
    }
    const response = jsonSuccess(report, { requestId });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    return error('UNAVAILABLE', 'Usage unavailable.', 503);
  }
}

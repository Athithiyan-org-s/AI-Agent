import { jsonError, jsonSuccess } from '@ai-platform/shared';
import { z } from 'zod';
import { requestIdFor } from '@/server/http';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { providerCatalog } from '@/server/ai/catalog';
import { getServerEnv } from '@/server/env.server';
import { readDirectRegistry, readRegistry } from '@/server/ai/registry';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  provider: z
    .enum(['openrouter', 'gemini', 'groq', 'deepseek'])
    .default('openrouter'),
  offset: z.coerce.number().int().min(0).max(2000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  candidatesOnly: z.enum(['true', 'false']).default('true'),
});

export async function GET(request: Request) {
  const requestId = requestIdFor(request);
  const error = (code: string, message: string, status: number) => {
    const response = jsonError(code, message, status, { requestId });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  };

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email_confirmed_at) {
      return error('UNAUTHORIZED', 'A verified account is required.', 401);
    }
    const { data, error: membershipError } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .limit(1)
      .maybeSingle();
    if (membershipError) {
      return error('UNAVAILABLE', 'Workspace check unavailable.', 503);
    }
    if (!data) {
      return error('FORBIDDEN', 'An active workspace is required.', 403);
    }
    const query = querySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    if (!query.success) {
      return error('INVALID_QUERY', 'Invalid catalog pagination.', 400);
    }
    const env = getServerEnv();
    const persistent = env.AI_PERSISTENT_CATALOG_ENABLED;
    const provider = query.data.provider;
    if (
      provider !== 'openrouter' &&
      (!persistent || !env.AI_DIRECT_DISCOVERY_ENABLED)
    ) {
      return error('NOT_FOUND', 'Direct catalog unavailable.', 404);
    }
    const catalog =
      provider === 'openrouter'
        ? persistent
          ? await readRegistry()
          : await providerCatalog.discover()
        : await readDirectRegistry(provider);
    const { offset, limit, candidatesOnly } = query.data;
    const filtered =
      candidatesOnly === 'true'
        ? catalog.models.filter((model) => model.catalogZeroPriceCandidate)
        : catalog.models;
    const response = jsonSuccess(
      {
        discoveredAt: catalog.discoveredAt,
        totalDiscovered: catalog.totalDiscovered,
        zeroPriceCandidates: catalog.zeroPriceCandidates,
        verifiedHostedFree: catalog.verifiedHostedFree,
        inferenceEnabled: false,
        catalogSource: persistent ? 'registry' : 'live-discovery',
        models: filtered.slice(offset, offset + limit),
        nextOffset: offset + limit < filtered.length ? offset + limit : null,
      },
      { requestId },
    );
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    return error('CATALOG_UNAVAILABLE', 'Model catalog unavailable.', 503);
  }
}

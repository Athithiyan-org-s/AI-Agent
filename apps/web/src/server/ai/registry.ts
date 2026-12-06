import 'server-only';
import { aiCatalogSchema, type AiCatalog } from '@ai-platform/contracts';
import { createSupabaseAdminClient } from '@/server/supabase/admin';
import { providerCatalog } from './catalog';

export async function readRegistry(): Promise<AiCatalog> {
  const client = createSupabaseAdminClient();
  const { data, error } = await client
    .rpc('read_ai_catalog_snapshot')
    .abortSignal(AbortSignal.timeout(5000));
  if (error || !data) throw new Error('Catalog registry unavailable');

  // The catalog contract accepts ISO timestamps with explicit UTC offsets.
  const parsed = aiCatalogSchema.parse(data);
  return parsed;
}

export async function refreshRegistry() {
  const catalog = await providerCatalog.discover();
  const client = createSupabaseAdminClient();
  const { data, error } = await client
    .rpc('store_ai_catalog_snapshot', { p_catalog: catalog })
    .abortSignal(AbortSignal.timeout(8000));
  if (error?.code === 'PT429') return { status: 'cooldown' as const };
  if (error || !data) throw new Error('Catalog publication failed');
  return {
    status: 'published' as const,
    snapshotId: data,
    totalDiscovered: catalog.totalDiscovered,
    zeroPriceCandidates: catalog.zeroPriceCandidates,
    verifiedHostedFree: 0,
  };
}

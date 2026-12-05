// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createCatalogService,
  createOpenRouterCatalogAdapter,
  normalizeOpenRouterCatalog,
  OPENROUTER_CATALOG,
} from './catalog';
import { authorizeCatalogInference } from './policy';

const now = new Date('2026-12-05T00:00:00.000Z');

function model(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    name: id,
    architecture: {
      input_modalities: ['text'],
      output_modalities: ['text'],
    },
    context_length: 8192,
    pricing: { prompt: '0', completion: '0' },
    ...overrides,
  };
}

function normalize(...data: unknown[]) {
  return normalizeOpenRouterCatalog({ data }, now);
}

afterEach(() => {
  vi.useRealTimers();
});

describe('provider catalog policy', () => {
  it('distinguishes discovery from verified free entitlement', () => {
    const catalog = normalize(
      model('example/chat:free'),
      model('example/chat'),
      model('example/paid', {
        pricing: { prompt: '0.0001', completion: '0' },
      }),
    );
    expect(catalog.totalDiscovered).toBe(3);
    expect(catalog.zeroPriceCandidates).toBe(1);
    expect(catalog.verifiedHostedFree).toBe(0);
    const candidate = catalog.models.find(
      (entry) => entry.catalogZeroPriceCandidate,
    )!;
    expect(candidate.accessClass).toBe('unknown');
    expect(candidate.freeEligible).toBe(false);
    expect(authorizeCatalogInference(candidate)).toEqual({
      allowed: false,
      code: 'FREE_PROVIDER_NOT_VERIFIED',
    });
  });

  it.each([
    ['missing', { prompt: '0' }],
    ['negative', { prompt: '-1', completion: '-1' }],
    ['blank', { prompt: '', completion: '0' }],
    ['non-string', { prompt: 0, completion: '0' }],
    ['additional fee', { prompt: '0', completion: '0', request: '0.01' }],
    ['overrides', { prompt: '0', completion: '0', overrides: [] }],
    [
      'tiny nonzero',
      { prompt: '0.00000000000000000000001', completion: '0' },
    ],
  ])('rejects %s pricing as a free candidate', (_label, pricing) => {
    const result = normalize(model('example/chat:free', { pricing }));
    expect(result.zeroPriceCandidates).toBe(0);
    expect(result.models[0]?.freeEligible).toBe(false);
  });

  it('rejects expired, unknown expiry and incompatible models', () => {
    const result = normalize(
      model('example/expired:free', { expiration_date: '2025-01-01' }),
      model('example/unknown:free', { expiration_date: 'invalid' }),
      model('example/image:free', {
        architecture: {
          input_modalities: ['text'],
          output_modalities: ['image'],
        },
      }),
    );
    expect(result.zeroPriceCandidates).toBe(0);
  });

  it('drops duplicate identifiers and invalid records', () => {
    const result = normalize(
      model('example/chat:free'),
      model('example/chat:free', {
        pricing: { prompt: '1', completion: '1' },
      }),
      model('https://invalid.example'),
      model('example/valid:free'),
      null,
    );
    expect(result.totalDiscovered).toBe(1);
    expect(result.models[0]?.providerModelId).toBe('example/valid:free');
  });

  it('preserves distinct modalities without inventing capabilities', () => {
    const result = normalize(
      model('example/multimodal', {
        architecture: {
          input_modalities: ['text', 'text', 'video', 'unsupported'],
          output_modalities: ['embeddings'],
        },
      }),
    );
    expect(result.models[0]?.inputModalities).toEqual(['text', 'video']);
    expect(result.models[0]?.outputModalities).toEqual(['embeddings']);
  });

  it('rejects an invalid catalog envelope', () => {
    expect(() => normalizeOpenRouterCatalog({ data: null }, now)).toThrow();
  });
});

describe('provider adapter and cache', () => {
  it('only reads the fixed public catalog without credentials', async () => {
    const transport = vi.fn(async () =>
      Response.json({ data: [model('example/chat:free')] }),
    );
    const adapter = createOpenRouterCatalogAdapter(transport);
    expect((await adapter.discover()).zeroPriceCandidates).toBe(1);
    expect(transport).toHaveBeenCalledWith(
      OPENROUTER_CATALOG,
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json' },
        redirect: 'error',
        cache: 'no-store',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('rejects upstream errors without returning their contents', async () => {
    const transport = vi.fn(async () =>
      new Response('private upstream content', { status: 429 }),
    );
    const adapter = createOpenRouterCatalogAdapter(transport);
    await expect(adapter.discover()).rejects.toThrow(
      'Provider catalog unavailable',
    );
  });

  it('rejects oversized response bodies', async () => {
    const transport = vi.fn(async () =>
      new Response('x'.repeat(8 * 1024 * 1024 + 1)),
    );
    const adapter = createOpenRouterCatalogAdapter(transport);
    const result = adapter.discover();
    await expect(result).rejects.toThrow('Catalog response too large');
  });

  it('coalesces requests and does not serve stale data on refresh failure', async () => {
    vi.useFakeTimers();
    const discover = vi.fn(async () => normalize(model('example/chat:free')));
    const service = createCatalogService({
      providerId: 'openrouter',
      discover,
    });
    const result = await Promise.all([service.discover(), service.discover()]);
    expect(result[0]).toEqual(result[1]);
    expect(discover).toHaveBeenCalledTimes(1);
    await service.discover();
    expect(discover).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_001);
    discover.mockRejectedValueOnce(new Error('offline'));
    await expect(service.discover()).rejects.toThrow('offline');
    await expect(service.discover()).resolves.toMatchObject({
      totalDiscovered: 1,
    });
    expect(discover).toHaveBeenCalledTimes(3);
  });
});

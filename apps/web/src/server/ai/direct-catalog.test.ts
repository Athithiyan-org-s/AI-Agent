// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { createDirectCatalogAdapter } from './direct-catalog';

const key = 'synthetic-test-key';
const gemini = {
  name: 'models/example',
  displayName: 'Example',
  inputTokenLimit: 1000,
  outputTokenLimit: 100,
  supportedGenerationMethods: ['generateContent'],
};

describe('direct provider discovery', () => {
  it('uses fixed Gemini list URLs and header-only credentials', async () => {
    const transport = vi.fn<typeof fetch>();
    transport
      .mockResolvedValueOnce(
        Response.json({ models: [gemini], nextPageToken: 'next-page' }),
      )
      .mockResolvedValueOnce(
        Response.json({ models: [{ ...gemini, name: 'models/second' }] }),
      );
    const adapter = createDirectCatalogAdapter('gemini', key, transport);
    const catalog = await adapter.discover();
    expect(catalog.totalDiscovered).toBe(2);
    expect(catalog.verifiedHostedFree).toBe(0);
    expect(catalog.zeroPriceCandidates).toBe(0);
    expect(catalog.models[0]).toMatchObject({
      providerModelId: 'models/example',
      inputTokenLimit: 1000,
      outputTokenLimit: 100,
      reportedMethods: ['generateContent'],
      inputModalities: [],
      outputModalities: [],
      accessClass: 'unknown',
      freeEligible: false,
    });
    const calls = transport.mock.calls;
    expect(calls).toHaveLength(2);
    for (const [url, init] of calls) {
      expect(String(url)).toContain(
        'https://generativelanguage.googleapis.com/v1beta/models?',
      );
      expect(String(url)).not.toContain(key);
      expect(init).toMatchObject({
        method: 'GET',
        headers: { Accept: 'application/json', 'x-goog-api-key': key },
        redirect: 'error',
        cache: 'no-store',
      });
    }
    expect(String(calls[1]?.[0])).toContain('pageToken=next-page');
  });

  it('rejects repeated page tokens without partial results', async () => {
    const transport = vi.fn(async () =>
      Response.json({ models: [gemini], nextPageToken: 'same' }),
    );
    const adapter = createDirectCatalogAdapter('gemini', key, transport);
    await expect(adapter.discover()).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
    expect(transport).toHaveBeenCalledTimes(2);
  });

  it('reads Groq model metadata without inferring free access', async () => {
    const transport = vi.fn(async () =>
      Response.json({
        data: [
          { id: 'example/model', active: true, context_window: 8192 },
          { id: 'disabled', active: false },
          { id: 'duplicate' },
          { id: 'duplicate' },
        ],
      }),
    );
    const adapter = createDirectCatalogAdapter('groq', key, transport);
    const catalog = await adapter.discover();
    expect(catalog.totalDiscovered).toBe(1);
    expect(catalog.models[0]).toMatchObject({
      providerModelId: 'example/model',
      contextWindow: 8192,
      inputModalities: [],
      outputModalities: [],
      reportedMethods: [],
      freeEligible: false,
    });
    expect(catalog.verifiedHostedFree).toBe(0);
    expect(transport).toHaveBeenCalledWith(
      new URL('https://api.groq.com/openai/v1/models'),
      expect.objectContaining({
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer ' + key,
        },
        redirect: 'error',
      }),
    );
  });

  it('blocks missing credentials before transport', async () => {
    const transport = vi.fn();
    const adapter = createDirectCatalogAdapter('groq', '', transport);
    await expect(adapter.discover()).rejects.toMatchObject({
      code: 'CREDENTIAL_MISSING',
    });
    expect(transport).not.toHaveBeenCalled();
  });

  it('classifies upstream failures without reading response details', async () => {
    const cases = [
      [401, 'PROVIDER_AUTH_FAILED'],
      [403, 'PROVIDER_AUTH_FAILED'],
      [429, 'PROVIDER_RATE_LIMITED'],
      [500, 'PROVIDER_UNAVAILABLE'],
    ] as const;
    for (const [status, code] of cases) {
      const transport = vi.fn(async () => new Response(key, { status }));
      const adapter = createDirectCatalogAdapter('groq', key, transport);
      await expect(adapter.discover()).rejects.toMatchObject({
        message: code,
        code,
      });
      expect(transport).toHaveBeenCalledTimes(1);
    }
  });

  it('rejects malformed responses without leaking parse errors', async () => {
    const transport = vi.fn(async () => new Response('invalid json'));
    const adapter = createDirectCatalogAdapter('groq', key, transport);
    await expect(adapter.discover()).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
  });
});

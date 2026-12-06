// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { decodeTextStream, type ProviderStreamEvent } from './stream';

const encode = new TextEncoder();
const frame = (value: unknown) => 'data: ' + JSON.stringify(value) + '\n\n';
const finish = frame({ choices: [{ delta: {}, finish_reason: 'stop' }] });
const done = 'data: [DONE]\n\n';
const text = frame({
  choices: [{ index: 0, delta: { content: 'Hello 🌍' }, finish_reason: null }],
});

function body(source: string, size: number) {
  const bytes = encode.encode(source);
  let pos = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (pos === bytes.length) {
        controller.close();
        return;
      }
      const end = Math.min(pos + size, bytes.length);
      controller.enqueue(bytes.slice(pos, end));
      pos = end;
    },
  });
}

async function collect(source: string, size = 7) {
  const events: ProviderStreamEvent[] = [];
  for await (const event of decodeTextStream(body(source, size))) {
    events.push(event);
  }
  return events;
}

describe('text-only provider stream decoder', () => {
  it('decodes split UTF-8 chunks and normalizes usage', async () => {
    const usage = frame({
      choices: [],
      usage: {
        prompt_tokens: 2,
        completion_tokens: 1,
        total_tokens: 3,
        cost: 0,
      },
    });
    const source = ': keepalive\n\n' + text + finish + usage + done;
    expect(await collect(source, 1)).toEqual([
      { type: 'text_delta', text: 'Hello 🌍' },
      {
        type: 'finish',
        reason: 'stop',
        usage: { inputTokens: 2, outputTokens: 1, totalTokens: 3 },
      },
    ]);
  });

  it.each(['\r\n', '\r'])('handles split line endings', async (ending) => {
    const source = (text + finish + done).replaceAll('\n', ending);
    expect(await collect(source, 1)).toEqual([
      { type: 'text_delta', text: 'Hello 🌍' },
      { type: 'finish', reason: 'stop', usage: null },
    ]);
  });

  it('rejects malformed, truncated and unsupported streams', async () => {
    const cases = [
      [text + done, 'PROVIDER_STREAM_TRUNCATED'],
      [text + finish, 'PROVIDER_STREAM_TRUNCATED'],
      [
        text + frame({ error: { message: 'private' } }),
        'PROVIDER_STREAM_FAILED',
      ],
      ['data: nonsense\n\n', 'PROVIDER_STREAM_INVALID'],
      [
        frame({ choices: [{ delta: { tool_calls: [{}] } }] }),
        'PROVIDER_STREAM_UNSUPPORTED',
      ],
      [
        finish + frame({ choices: [], usage: { cost: 0.001 } }) + done,
        'PROVIDER_COST_UNSAFE',
      ],
      [
        finish + frame({ choices: [], usage: { total_tokens: -1 } }) + done,
        'PROVIDER_STREAM_INVALID',
      ],
      ['data: ' + 'a'.repeat(140000) + '\n\n', 'PROVIDER_STREAM_LIMIT'],
      [
        frame({ choices: [{ delta: {}, finish_reason: 'error' }] }),
        'PROVIDER_STREAM_FAILED',
      ],
      [
        finish + frame({ choices: [{ delta: { content: 'late' } }] }) + done,
        'PROVIDER_STREAM_INVALID',
      ],
    ];
    for (const [source, code] of cases) {
      await expect(collect(source!, 8192)).rejects.toMatchObject({
        message: code,
        code,
      });
    }
  });

  it('cancels a pending reader without accepting a partial completion', async () => {
    const controller = new AbortController();
    let cancelled = false;
    const stalled = new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
      },
    });
    const stream = decodeTextStream(stalled, controller.signal);
    const pending = stream.next();
    controller.abort();
    await expect(pending).rejects.toMatchObject({
      code: 'PROVIDER_STREAM_CANCELLED',
    });
    expect(cancelled).toBe(true);
  });
});

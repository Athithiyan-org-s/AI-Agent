import { describe, it, expect } from 'vitest';
import { jsonSuccess, jsonError, safeErrorMessage } from './index';
describe('API helpers', () => {
  it('success envelope', async () =>
    expect(await jsonSuccess({ ok: 1 }).json()).toEqual({ data: { ok: 1 } }));
  it('error envelope/status', async () => {
    const r = jsonError('BAD', 'No', 400);
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ error: { code: 'BAD', message: 'No' } });
  });
  it('safe unknown', () =>
    expect(safeErrorMessage(null)).toBe('Unexpected error'));
});

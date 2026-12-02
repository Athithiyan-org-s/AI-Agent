import { describe, it, expect } from 'vitest';
import {
  paginationSchema,
  executionStatusSchema,
  providerMetadataSchema,
} from './index';
describe('contracts', () => {
  it('pagination defaults', () =>
    expect(paginationSchema.parse({}).limit).toBe(25));
  it('rejects invalid status', () =>
    expect(executionStatusSchema.safeParse('bogus').success).toBe(false));
  it('validates provider shape', () =>
    expect(
      providerMetadataSchema.safeParse({
        id: 'x',
        displayName: 'X',
        credentialType: 'api-key',
      }).success,
    ).toBe(true));
});

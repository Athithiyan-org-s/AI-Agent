import {z} from 'zod';
export const localStatus=z.object({
  workspace_id:z.string().uuid(),model:z.literal('thinkframe-local'),
  state:z.enum(['disabled','ready','unavailable']),
  observed_at_ms:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),cached:z.boolean(),
  durable_configured:z.boolean(),semantic_configured:z.boolean(),privacy:z.literal('local_only'),
}).strict();
export type LocalStatus=z.infer<typeof localStatus>;

// Client transport types only. Python owns execution, policy and persistence.
import { z } from 'zod';

const id = z.string().uuid();
const scope = { workspace_id: id };
export const geminiCommand = z.discriminatedUnion('operation', [
  z.object({ ...scope, operation: z.literal('list') }).strict(),
  z.object({
    ...scope,
    operation: z.literal('submit'),
    id,
    prompt: z.string().min(1).max(4000),
    max_output: z.number().int().min(1).max(512),
    consent: z.literal(true),
  }).strict(),
  z.object({
    ...scope,
    operation: z.literal('regenerate'),
    id,
    source_id: id,
    consent: z.literal(true),
  }).strict(),
  z.object({
    ...scope,
    operation: z.literal('compare'),
    ids: z.array(id).min(2).max(3),
  }).strict(),
  z.object({
    ...scope,
    operation: z.literal('read'),
    id,
  }).strict(),
  z.object({
    ...scope,
    operation: z.literal('cancel'),
    id,
  }).strict(),
  z.object({
    ...scope,
    operation: z.literal('forget'),
    id,
  }).strict(),
]);
export type GeminiCommand = z.infer<typeof geminiCommand>;

const usage = z.object({
  input_tokens: z.number().int().min(0).max(1000000),
  output_tokens: z.number().int().min(1).max(512),
  total_tokens: z.number().int().min(1).max(1000000),
  cost_status: z.literal('zero_verified'),
}).strict();

export const geminiRun = z.object({
  id,
  workspace_id: id,
  actor_id: id,
  kind: z.literal('gemini_chat'),
  state: z.enum(['queued', 'running', 'succeeded', 'failed', 'cancelled', 'reconciliation_required']),
  prompt: z.string().min(1).max(4000),
  model_id: z.string().regex(/^models\/[a-zA-Z0-9._-]+$/).max(200),
  max_output: z.number().int().min(1).max(512),
  created_at: z.string(),
  expires_at: z.string(),
  error_code: z.string().nullable(),
  answer_state: z.enum(['not_available', 'accounting_pending', 'available']),
  answer: z.string().max(12000).nullable(),
  usage: usage.nullable(),
}).strict().superRefine((row, ctx) => {
  const released = row.answer_state === 'available';
  const invalid = released
    ? row.state !== 'succeeded' || !row.answer?.trim() || !row.usage ||
      row.usage.output_tokens > row.max_output ||
      row.usage.input_tokens + row.usage.output_tokens > row.usage.total_tokens ||
      new TextEncoder().encode(row.answer).length > 12000
    : row.answer !== null || row.usage !== null ||
      (row.answer_state === 'accounting_pending' && row.state !== 'succeeded') ||
      (row.answer_state === 'not_available' && row.state === 'succeeded');
  if (invalid) ctx.addIssue({ code: 'custom', message: 'Invalid answer release' });
});
export const geminiHistory = z.array(geminiRun).max(10);
export const geminiCancel = z.object({
  status: z.enum(['CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED']),
}).strict();
export const geminiForget = z.object({ removed: z.boolean() }).strict();
export type GeminiRun = z.infer<typeof geminiRun>;

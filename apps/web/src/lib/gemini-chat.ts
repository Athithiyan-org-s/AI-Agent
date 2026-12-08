// Client transport types only. Python owns execution, policy and persistence.
import { z } from 'zod';

const id = z.string().uuid();
const scope = { workspace_id: id };
const contextFields = {
  ...scope, id, mode: z.enum(['chat','agent']),
  prompt: z.string().min(1).max(2000),
  max_output: z.number().int().min(1).max(512),
  document_query: z.string().min(1).max(256).nullable(),
  use_memories: z.boolean(),
};
export const geminiCommand = z.discriminatedUnion('operation', [
  z.object({ ...scope, operation: z.literal('list') }).strict(),
  z.object({ ...contextFields, operation: z.literal('context_preview') }).strict(),
  z.object({ ...contextFields, operation: z.literal('context_submit'),
    digest: z.string().regex(/^[a-f0-9]{64}$/), consent: z.literal(true),
  }).strict(),
  z.object({ ...scope, operation: z.literal('agent_list') }).strict(),
  z.object({ ...scope, operation: z.literal('agent_read'), root_id: id }).strict(),
  z.object({
    ...scope, operation: z.literal('agent_start'), id,
    task: z.string().min(1).max(1200), max_output: z.number().int().min(1).max(512),
    consent: z.literal(true),
  }).strict(),
  z.object({
    ...scope, operation: z.literal('agent_advance'), root_id: id,
    stage: z.enum(['review','finalize']), consent: z.literal(true),
  }).strict(),
  z.object({
    ...scope, operation: z.literal('continue'), id, source_id: id,
    prompt: z.string().min(1).max(2000), max_output: z.number().int().min(1).max(512),
    consent: z.literal(true),
  }).strict(),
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

export const geminiAgent = z.object({
  root_id: id, workspace_id: id, actor_id: id,
  task: z.string().min(1).max(1200),
  max_output: z.number().int().min(1).max(512),
  stages: z.array(z.object({
    role: z.enum(['draft','review','finalize']), id, run: geminiRun.nullable(),
  }).strict()).length(3),
  next_stage: z.enum(['review','finalize']).nullable(),
}).strict().superRefine((view, ctx) => {
  if (view.stages.map((stage) => stage.role).join(',') !== 'draft,review,finalize' ||
      view.stages[0].id !== view.root_id || !view.stages[0].run ||
      new Set(view.stages.map((stage) => stage.id)).size !== 3 ||
      view.stages.some((stage) => stage.run && (stage.run.id !== stage.id ||
        stage.run.actor_id !== view.actor_id || stage.run.workspace_id !== view.workspace_id)))
    ctx.addIssue({ code: 'custom', message: 'Invalid agent view' });
});
export type GeminiAgent = z.infer<typeof geminiAgent>;

export const geminiContextPreview = z.object({
  ...scope, id, actor_id: id, mode: z.enum(['chat','agent']),
  model_id: z.string().regex(/^models\/[a-zA-Z0-9._-]+$/).max(200),
  max_output: z.number().int().min(1).max(512),
  prompt: z.string().min(1).max(4000),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  documents: z.array(z.object({
    document_id: id, revision: z.string().regex(/^[a-f0-9]{64}$/),
    ordinal: z.number().int().min(0).max(511),
  }).strict()).max(4),
  memory_ids: z.array(id).max(2),
}).strict().refine((row) => new TextEncoder().encode(row.prompt).length <= 4000 &&
  row.documents.length + row.memory_ids.length > 0);
export type GeminiContextPreview = z.infer<typeof geminiContextPreview>;

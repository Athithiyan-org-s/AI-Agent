import { z } from 'zod';

const id = z.string().uuid();
const scope = { workspace_id: id };
const mode = z.enum(['chat', 'team']);
const prompt = z.string().min(1).max(8000);
const maxOutput = z.number().int().min(1).max(512);

export const localCommand = z.discriminatedUnion('operation', [
  z.object({ ...scope, operation: z.literal('list') }).strict(),
  z.object({
    ...scope, operation: z.literal('submit'), id, mode,
    prompt: prompt.max(4000), max_output: maxOutput, parent_id: id.nullable(),
  }).strict(),
  z.object({
    ...scope, operation: z.literal('direct'), mode, prompt,
    max_output: maxOutput, use_documents: z.boolean(), use_memories: z.boolean(),
    task: z.enum(['research','coding','documents','data']).optional(), data_csv: z.string().max(16384).optional(),
  }).strict(),
  z.object({ ...scope, operation: z.literal('read'), id }).strict(),
  z.object({ ...scope, operation: z.literal('cancel'), id }).strict(),
  z.object({ ...scope, operation: z.literal('forget'), id }).strict(),
]);
export type LocalCommand = z.infer<typeof localCommand>;

const step = z.object({
  role: z.enum(['chat', 'draft', 'review', 'finalize']),
  text: z.string().max(1800),
  prompt_tokens: z.number().int().min(0).max(4096),
  completion_tokens: maxOutput,
}).strict();
const result = z.object({
  model: z.literal('thinkframe-local'),
  text: z.string().min(1).max(32768),
  finish_reason: z.enum(['stop', 'length']),
  prompt_tokens: z.number().int().min(0).max(4096),
  completion_tokens: maxOutput,
  cost_status: z.literal('local_no_provider_charge'),
}).strict();

const planned = result.extend({
  steps: z.array(step).min(1).max(3),
  total_prompt_tokens: z.number().int().min(0).max(12288),
  total_completion_tokens: z.number().int().min(1).max(1024),
}).strict();

export const localResult = z.union([planned, result]);
export const dataProfile = z.object({
  rows:z.number().int().min(1).max(250),
  columns:z.array(z.object({
    name:z.string().min(1).max(40), missing:z.number().int().min(0).max(250),
    numeric:z.number().int().min(0).max(250), other:z.number().int().min(0).max(250),
    minimum:z.string().nullable().optional(), maximum:z.string().nullable().optional(), mean:z.string().nullable().optional(),
  }).strict()).min(1).max(12),
}).strict().refine(p=>p.columns.every(c=>c.missing+c.numeric+c.other===p.rows));
export const directResult = z.object({
  data_profile:dataProfile.optional(),
  result: localResult,
  documents: z.array(z.object({
    document_id: id,
    revision: z.string().regex(/^[a-f0-9]{64}$/),
    ordinal: z.number().int().min(0).max(511),
  }).strict()).max(4),
  memory_ids: z.array(id).max(2),
}).strict();
export type DirectResult = z.infer<typeof directResult>;

export const localRun = z.object({
  id,
  workspace_id: id,
  actor_id: id,
  resource_id: id,
  kind: z.literal('local_chat'),
  state: z.enum(['queued','running','succeeded','failed','cancelled','reconciliation_required']),
  attempt: z.number().int().min(0).max(5),
  max_attempts: z.number().int().min(1).max(5),
  fence: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  deadline: z.string(),
  lease_until: z.string().nullable(),
  effect_started: z.boolean(),
  cancel_requested: z.boolean(),
  result: planned.nullable(),
  error_code: z.string().nullable(),
  mode,
  prompt: z.string().min(1).max(4000),
  max_output: maxOutput,
  parent_id: id.nullable(),
  expires_at: z.string(),
  created_at: z.string(),
}).strict().superRefine((row, ctx) => {
  const r = row.result;
  if (row.id !== row.resource_id ||
      ((row.state === 'succeeded') !== (r !== null)) ||
      (r && (new TextEncoder().encode(r.text).length > 12000 ||
        r.steps.map((s) => s.role).join(',') !== (row.mode === 'team' ? 'draft,review,finalize' : 'chat'))))
    ctx.addIssue({ code: 'custom', message: 'Invalid local run' });
});
export const localHistory = z.array(localRun).max(10);
export const localCancel = z.object({
  status: z.enum(['CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED']),
}).strict();
export const localForget = z.object({ removed: z.boolean() }).strict();
export type LocalRun = z.infer<typeof localRun>;

import { z } from 'zod';

export const toolNames = ['text_stats', 'sha256', 'json_keys'] as const;
const id = z.string().uuid();
const nodeName = z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/);
export const workflowNode = z.object({
  id: nodeName,
  tool: z.enum(toolNames),
  input: z.string().max(8192).nullable().optional(),
  from_node: nodeName.nullable().optional(),
}).strict().refine(n => (typeof n.input === 'string') !== (typeof n.from_node === 'string'));
export const planSchema = z.array(workflowNode).min(1).max(8).superRefine((plan, ctx) => {
  const seen = new Set<string>();
  for (const node of plan) {
    if (seen.has(node.id) || (node.from_node && !seen.has(node.from_node))) {
      ctx.addIssue({code: 'custom', message: 'Invalid node dependency'});
    }
    seen.add(node.id);
  }
});
const scope = {workspace_id: id};
const target = {...scope, id};
export const workflowCommand = z.discriminatedUnion('operation', [
  z.object({...scope, operation:z.literal('list')}).strict(),
  z.object({...target, operation:z.literal('submit'),plan:planSchema}).strict(),
  z.object({...target, operation:z.literal('read')}).strict(),
  z.object({...target, operation:z.literal('cancel')}).strict(),
]);
export const scheduleCommand = z.discriminatedUnion('operation', [
  z.object({...scope, operation:z.literal('list')}).strict(),
  z.object({...target,operation:z.literal('create'),title:z.string().min(1).max(120),
    plan:planSchema,trigger_kind:z.enum(['interval','webhook']),
    interval_minutes:z.number().int().min(15).max(1440).nullable(),max_runs:z.number().int().min(1).max(100),consent:z.literal(true)}).strict(),
  z.object({...target,operation:z.literal('pause'),revision:z.number().int().min(1).max(2147483647)}).strict(),
  z.object({...target,operation:z.literal('resume'),revision:z.number().int().min(1).max(2147483647)}).strict(),
  z.object({...target,operation:z.literal('revoke'),revision:z.number().int().min(1).max(2147483647)}).strict(),
  z.object({...target,operation:z.literal('trigger'),event_id:id}).strict(),
]);
export const workflowRun = z.object({
  ...target, actor_id:id, resource_id:id, kind:z.literal('workflow_run'),
  state:z.enum(['queued','running','succeeded','failed','cancelled','reconciliation_required']),
  attempt:z.number().int().min(0).max(5),max_attempts:z.number().int().min(1).max(5),
  fence:z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  deadline:z.string(),lease_until:z.string().nullable(),effect_started:z.boolean(),cancel_requested:z.boolean(),
  result:z.record(z.string(),z.unknown()).nullable(),error_code:z.string().nullable(),
}).strict().refine(row=>row.resource_id===row.id);
export const workflowSchedule = z.object({
  ...target, actor_id:id, title:z.string().max(120),plan:planSchema,
  trigger_kind:z.enum(['interval','webhook']),interval_minutes:z.number().int().min(15).max(1440).nullable(),
  max_runs:z.number().int().min(1).max(100),runs_created:z.number().int().min(0).max(100),
  state:z.enum(['active','paused','finished','revoked','expired']),revision:z.number().int().min(1).max(2147483647),
  next_at:z.string().nullable(),last_job_id:id.nullable(),last_outcome:z.enum(['queued','capacity_skipped','revoked','expired']).nullable(),
  created_at:z.string(),expires_at:z.string(),
}).strict().refine(s=>s.runs_created<=s.max_runs&&(s.trigger_kind==='interval')===(s.interval_minutes!==null));
export const cancelStatus = z.object({status:z.enum(['CANCEL_REQUESTED','CANCELLED','SUCCEEDED','FAILED','RECONCILIATION_REQUIRED'])}).strict();
export type WorkflowCommand = z.infer<typeof workflowCommand>;
export type ScheduleCommand = z.infer<typeof scheduleCommand>;
export type WorkflowNode = z.infer<typeof workflowNode>;
export type WorkflowRun = z.infer<typeof workflowRun>;
export type WorkflowSchedule = z.infer<typeof workflowSchedule>;

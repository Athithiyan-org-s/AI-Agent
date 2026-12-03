import { z } from 'zod';

export const agentAutonomySchema = z.enum(['supervised', 'assisted', 'autonomous']);

export const agentBudgetSchema = z.object({
  maxSteps: z.number().int().min(1).max(25).default(8),
  timeoutMs: z.number().int().min(1_000).max(300_000).default(60_000),
  maxOutputTokens: z.number().int().min(1).max(8_192).default(2_048),
});

export const agentDefinitionSchema = z.object({
  id: z.string().uuid().optional(),
  workspaceId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  instructions: z.string().trim().min(1).max(12_000),
  model: z.object({
    providerId: z.string().trim().min(1).max(80),
    modelId: z.string().trim().min(1).max(160),
  }).strict(),
  toolAllowlist: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  memoryScope: z.enum(['conversation', 'run']).default('conversation'),
  autonomy: agentAutonomySchema.default('supervised'),
  budget: agentBudgetSchema.default({}),
}).strict();

export const agentRunCreateSchema = z.object({
  agentId: z.string().uuid(),
  workspaceId: z.string().uuid(),
  input: z.string().trim().min(1).max(32_000),
  idempotencyKey: z.string().min(1).max(128).regex(/^[a-zA-Z0-9._:-]+$/),
  conversationId: z.string().uuid().optional(),
}).strict();

export const agentRunStatusSchema = z.enum([
  'queued',
  'running',
  'awaiting_approval',
  'completed',
  'failed',
  'cancelled',
]);

export const agentRunEventSchema = z.object({
  runId: z.string().uuid(),
  sequence: z.number().int().positive(),
  correlationId: z.string().min(1).max(128),
  type: z.enum([
    'run.started',
    'run.progress',
    'run.output.delta',
    'run.output.completed',
    'run.awaiting_approval',
    'run.failed',
    'run.cancelled',
  ]),
  occurredAt: z.string().datetime(),
  payload: z.unknown(),
}).strict();

export type AgentDefinition = z.infer<typeof agentDefinitionSchema>;
export type AgentBudget = z.infer<typeof agentBudgetSchema>;
export type AgentRunCreate = z.infer<typeof agentRunCreateSchema>;
export type AgentRunStatus = z.infer<typeof agentRunStatusSchema>;
export type AgentRunEvent = z.infer<typeof agentRunEventSchema>;

const allowedTransitions: Record<AgentRunStatus, readonly AgentRunStatus[]> = {
  queued: ['running', 'cancelled'],
  running: ['awaiting_approval', 'completed', 'failed', 'cancelled'],
  awaiting_approval: ['running', 'failed', 'cancelled'],
  completed: [],
  failed: [],
  cancelled: [],
};

export function canTransitionAgentRun(
  current: AgentRunStatus,
  next: AgentRunStatus,
): boolean {
  return allowedTransitions[current].includes(next);
}

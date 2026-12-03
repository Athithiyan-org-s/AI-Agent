import { describe, expect, it } from 'vitest';
import {
  agentDefinitionSchema,
  agentRunCreateSchema,
  agentRunEventSchema,
  canTransitionAgentRun,
} from './agent-runtime';

const workspaceId = '11111111-1111-4111-8111-111111111111';
const agentId = '22222222-2222-4222-8222-222222222222';
const runId = '33333333-3333-4333-8333-333333333333';

describe('agent runtime contracts', () => {
  it('applies bounded defaults to agent definitions', () => {
    const parsed = agentDefinitionSchema.parse({
      workspaceId,
      name: 'Support agent',
      instructions: 'Answer support questions.',
      model: { providerId: 'deepseek', modelId: 'deepseek-flash' },
    });
    expect(parsed.budget.maxSteps).toBe(8);
    expect(parsed.budget.timeoutMs).toBe(60_000);
    expect(parsed.autonomy).toBe('supervised');
    expect(parsed.toolAllowlist).toEqual([]);
    expect(parsed.memoryScope).toBe('conversation');
  });

  it('rejects unbounded execution budgets and unknown fields', () => {
    const result = agentDefinitionSchema.safeParse({
      workspaceId,
      name: 'Agent',
      instructions: 'Do work',
      model: { providerId: 'p', modelId: 'm' },
      budget: { maxSteps: 1000 },
      unsafeExtra: true,
    });
    expect(result.success).toBe(false);
  });

  it('requires a scoped run and an idempotency key', () => {
    expect(agentRunCreateSchema.safeParse({
      agentId,
      workspaceId,
      input: 'Summarize this.',
      idempotencyKey: 'request-001',
    }).success).toBe(true);
    expect(agentRunCreateSchema.safeParse({
      agentId,
      workspaceId,
      input: ' ',
      idempotencyKey: '',
    }).success).toBe(false);
  });

  it('validates ordered, correlated run events', () => {
    expect(agentRunEventSchema.safeParse({
      runId,
      sequence: 1,
      correlationId: 'trace-1',
      type: 'run.started',
      occurredAt: '2026-12-03T16:00:00.000Z',
      payload: {},
    }).success).toBe(true);
    expect(agentRunEventSchema.safeParse({
      runId,
      sequence: 0,
      correlationId: '',
      type: 'run.started',
      occurredAt: 'not-a-date',
      payload: {},
    }).success).toBe(false);
  });

  it('allows only forward lifecycle transitions and keeps terminal states final', () => {
    expect(canTransitionAgentRun('queued', 'running')).toBe(true);
    expect(canTransitionAgentRun('running', 'awaiting_approval')).toBe(true);
    expect(canTransitionAgentRun('awaiting_approval', 'running')).toBe(true);
    expect(canTransitionAgentRun('completed', 'running')).toBe(false);
    expect(canTransitionAgentRun('failed', 'completed')).toBe(false);
    expect(canTransitionAgentRun('cancelled', 'running')).toBe(false);
  });
});

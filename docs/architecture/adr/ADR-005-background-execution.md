# ADR-005: Durable Execution

Status: Worker technology selection superseded by ADR-007 during the Python migration. Historical decision follows.

Status: Accepted. Owner approval: 2026-11-28.Decision: Trigger.dev behind ExecutionService; Supabase authoritative state; one engine. Alternatives Temporal/BullMQ/edge. Durable tasks/retries/waits/concurrency with less operations; plan/region/retention dependency. Scoped IDs, reauthorization, no secrets in task payload, idempotency and budgets. Revisit Temporal for replay-heavy/enterprise/multilingual needs.

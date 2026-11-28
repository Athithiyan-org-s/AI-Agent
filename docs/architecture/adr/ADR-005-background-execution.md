# ADR-005: Durable Background Execution
Status: Proposed; owner approval pending. Date: 2026-11-28.
Context: agent/ingestion/media/schedules outlive HTTP and need retries, recovery, cancellation, idempotency and approvals.
Options: Trigger.dev; Temporal; BullMQ; Supabase Edge/background.
Decision: Trigger.dev MVP behind ExecutionService; Supabase authoritative state; one engine.
Pros: TypeScript durable tasks, retries/schedules/concurrency/waits; less operations.
Cons: managed dependency, region/retention/plan constraints; checkpoint vs Temporal replay.
Security: scoped IDs, no secrets in payload, reauthorization, least privilege, cancel/budget/idempotent side effects.
Cost: compute/run usage; dev credits may fit. AI separate.
Migration: Temporal if multi-language, replay-heavy, long-lived, enterprise control or provider limits.

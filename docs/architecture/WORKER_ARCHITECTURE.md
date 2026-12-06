# Worker Architecture

Status: Historical TypeScript proposal. ADR-007 supersedes the worker technology selection. The durability and recovery requirements below apply to the Python worker evaluation.

Decision: Trigger.dev proposed for MVP behind platform ExecutionService; Supabase is authoritative run/task state. Use one engine, not Trigger + Temporal + BullMQ.

TypeScript durable tasks, retries, schedules, concurrency and human-wait patterns reduce operations. Before production verify regions, data handling, limits, retention, self-hosting and cost. Trade-offs include managed dependency and checkpoint/resume vs Temporal replay.

| Workload                      | Runtime                                               |
| ----------------------------- | ----------------------------------------------------- |
| Short API                     | Next.js BFF                                           |
| Streaming chat                | BFF + gateway, persisted state/cancel                 |
| Agent run                     | Durable task                                          |
| Compare                       | Bounded fan-out, independent outcomes                 |
| Document ingestion/embeddings | Worker, isolated parser, idempotent                   |
| Audio/video                   | Durable provider job/poll/webhook                     |
| Schedules                     | Durable scheduler with tenant/timezone/misfire policy |
| Webhooks                      | Short handler: verify, persist inbox, dispatch        |

Reliability: source of truth Supabase; stable idempotency; transactional outbox where needed; scoped worker; lease/heartbeat; stale recovery; transient-only retries with jitter/cap; dead-letter visibility; explicit cancellation; side-effect dedupe; approval waits suspend compute when supported. Payloads reference protected records, not secrets or large files.

ExecutionService: start, cancel, resume, status, dispatch. Provider SDK stays in infrastructure.

Trigger: MVP DX/managed operation. Temporal: durable event history/replay, multi-language, more ops. BullMQ: queue primitives but application builds workflow recovery/approval/idempotency. Temporal reconsider for multi-language, replay-heavy, long-lived or enterprise workflows.

Worker identity separate from user; reauthorize run/workspace; least privilege; enforce concurrency, tokens/cost/time/tool/retry/payload budgets. Track worker and AI costs separately.

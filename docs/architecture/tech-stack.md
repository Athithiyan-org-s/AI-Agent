# Technology Stack Evaluation

**Status:** Options to evaluate; not yet approved.

Supabase is mandatory for PostgreSQL, Auth, Storage, Realtime, RLS, pgvector, migrations, and generated types. Secrets/provider credentials must remain server-side. Long-running agents, workflows, and file processing require suitable workers.

## Selection criteria

Developer productivity, type safety, maturity, maintainability, performance, cross-platform support, security, accessibility, streaming, background jobs, deployment complexity, and cost.

## Options to evaluate

- Web: React + TypeScript ecosystem versus alternatives; prioritize streaming, accessible components, complex workflow/node editors, and reuse.
- Desktop: Tauri versus Electron; evaluate footprint, local AI, filesystem access, OS permissions, updates, and frontend reuse.
- Mobile: React Native versus Flutter; evaluate shared design, native voice/camera/files, notifications, performance, and team familiarity.
- AI gateway: custom adapter layer versus gateway product; retain normalized provider contracts, credential isolation, capabilities, routing, usage, and errors.
- Agent runtime: framework versus custom; require bounded steps, state, traces, permissions, retries, cancellation, checkpointing, approval, provider portability.
- Workflow runtime: durable workflow engine versus queue/state machine; require retries, timeout, idempotency, pause/resume, history, scheduling, versioning.
- Worker/queue: managed or dedicated; support agent runs, ingestion, workflows, media and schedules.

For each decision record options, tradeoffs, rationale, operations, cost, risks, and migration path. Avoid dependency installation before stack approval.


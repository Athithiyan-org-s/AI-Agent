# Architecture Review

## Existing design strengths

- Client/API/backend/provider/worker boundaries are already expressed.
- Supabase is explicitly primary; RLS and server-side secrets are called out.
- Provider adapters declare capabilities instead of assuming API parity.
- Agent execution has a persisted lifecycle and explicit budget/approval gates.
- Trust boundaries and realtime-as-notification (not source of truth) are described.

## Gaps and required refinements

1. **API boundary:** define endpoint contracts, request schemas, authorization middleware, versioning, streaming protocol and idempotency keys.
2. **Credential vault:** decide managed secret store or envelope encryption; include rotation, access audit and provider connection test isolation.
3. **Provider gateway:** typed operations, feature-specific adapters, normalized errors, retry classification, circuit breakers, model entitlement and capability validation.
4. **Model catalog:** store provider-scoped model IDs, discovery timestamps, source, verified state, capability version, context limits, deprecation/availability and pricing provenance.
5. **Execution service:** define state transitions, lease/heartbeat, idempotency, outbox, cancellation, worker recovery, concurrency and terminal states.
6. **Tool governance:** separate tool definition from handler implementation; validate schemas; enforce policy server-side; approval must bind to exact action parameters, actor, expiry and execution.
7. **Knowledge:** ingestion pipeline, malware/parser isolation, tenant-scoped embedding, vector index strategy, retention/deletion and citation references.
8. **Local gateway:** user-configured endpoint trust; DNS/IP and redirect validation; avoid server-side SSRF to private networks; clarify local network connectivity model.
9. **Observability:** traces/correlation IDs, safe logs, metrics for latency/errors/retries/queue age/provider spend; redact prompt and secrets.
10. **Cost and abuse:** atomic budget reservation, provider spend estimates, concurrency quotas, token/context limits, tool call limits and rate limiting.
11. **Multi-tenant/org:** workspace membership and role checks, policy cache invalidation, org admin boundaries, invitation lifecycle.
12. **External side effects:** transactional outbox, idempotency, approval preview, retries with deduplication, compensating actions where possible.
13. **Media:** async job abstraction and asset lifecycle; provider-specific parameters and unsupported capability states.
14. **Deployment:** separate dev/staging/prod Supabase, migrations promotion, worker scaling, backup/restore, secrets rotation and rollback.

## MVP architecture boundary

Keep the first release as a modular monolith with separable services: identity/workspaces, provider connections, catalog, chat, comparison, basic agent execution, tools/approval, usage. Do not prematurely deploy every bounded context as a microservice. Worker execution is a separate process/service because durability and resource isolation matter.

## Logical architecture

```mermaid
flowchart TD
  C[Web / Desktop / Mobile] --> API[Application BFF / API]
  API --> AUTH[Supabase Auth]
  API --> DB[(Postgres + RLS)]
  API --> ST[Storage]
  API --> RT[Realtime events]
  API --> GW[AI Gateway]
  GW --> REG[Model Registry + Router]
  GW --> AD[Provider Adapter Interface]
  AD --> P[Cloud Providers / Local Gateway]
  GW --> EX[Execution Service]
  EX --> Q[Durable Queue / Workflow Engine]
  Q --> W[Isolated Workers]
  W --> TOOLS[Tool Handlers + Policy]
  TOOLS --> EXT[Approved External Services]
  EX --> AP[Approval Service]
  DB --> OBS[Telemetry / Usage / Audit]
  W --> KB[Ingestion + Retrieval]
  KB --> V[(pgvector)]
```

## Request data flow

1. Client authenticates; API validates session and workspace membership/role.
2. API validates payload and idempotency key; creates durable request/usage reservation as needed.
3. Gateway resolves provider connection and model availability; capability checks precede routing.
4. For synchronous chat, adapter streams through a normalized protocol; usage and terminal state persist.
5. For agents/workflows, execution is persisted then enqueued; worker lease/heartbeat is maintained.
6. Agent plans are treated as untrusted; each tool action is schema-validated and policy-checked.
7. Sensitive action creates approval request; execution waits until approval is valid for the exact action.
8. Tool handler executes in a scoped environment; results are stored safely and trace events persisted.
9. Worker updates durable state and emits Realtime events; client can reconnect and fetch authoritative state.
10. Completion, cancellation, failure or timeout is persisted with safe error category and cost/usage.

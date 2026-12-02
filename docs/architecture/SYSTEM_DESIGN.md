# System Design

Status: Accepted; owner approval 2026-11-28.

Modular monolith for web/API/domain plus durable workers. Clients → Next BFF → Supabase Auth/Postgres RLS/Storage/Realtime → AI Gateway/adapters → worker runtime → approved providers/tools.

Modules: workspaces, providers/models, chat, compare, agents, tools/approvals, usage, later knowledge/workflows/integrations.

Auth and workspace membership validated server-side; files/model outputs/tools are untrusted; secrets stay server-only. Realtime is not source of truth.

Chat flow: auth → validation → workspace auth → model/capability → budget reservation → persist → stream → persist usage/result → settle. Durable agent: validated policy/run → dispatch → worker reauthorize → model/tool policy → approval → idempotent action → trace → limits/cancel → settle.

Supabase Postgres authoritative; RLS required; direct client only safe RLS data, sensitive operations server-side. Edge Functions short glue only.

Reliability: idempotency/outbox, leases, recovery, bounded retry, atomic budgets, concurrency limits, cancellation and redacted correlation logs.

MVP: foundation, Supabase/auth/RLS, providers/catalog, chat, compare, bounded agents/tools/approvals, usage and tests.

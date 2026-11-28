# System Design
Status: Proposed; approval pending.

## Style
Modular monolith for web/API/domain plus separate durable workers. Avoid premature microservices; each module owns use cases, contracts and data access.

~~~mermaid
flowchart TD
 Clients[Web / Desktop later / Mobile later] --> BFF[Next.js BFF]
 BFF --> Auth[Supabase Auth]
 BFF --> DB[(Postgres + RLS)]
 BFF --> Storage[Private Storage]
 BFF --> RT[Realtime notifications]
 BFF --> AI[AI Gateway]
 AI --> Providers[Provider adapters]
 BFF --> Jobs[Trigger.dev proposed]
 Jobs --> Workers[Durable workers]
 Workers --> AI
 Workers --> Tools[Tool handlers + policy]
 Tools --> External[Approved external systems]
 Workers --> DB
~~~

Modules: identity/workspaces; provider connections; model registry; chat; comparison; agent runtime; tool registry; approvals; usage/budgets; later knowledge, workflows and integrations.

Trust boundaries: client workspace IDs untrusted; auth and membership verified server-side. Model responses, files, websites and tool outputs untrusted. Agent instructions cannot grant permissions. Provider keys and privileged Supabase secrets server-only. Realtime not source of truth.

Streaming chat: authenticate → validate → workspace authorization → resolve model/capability → reserve budget → persist request → stream normalized events → persist response/usage/terminal state → settle budget. Cancellation propagated where supported.

Durable agent: validate definition/grants/limits → create run/reservation idempotently → dispatch → worker rechecks scope → model step → validate tool call → independent policy → approval pause if needed → execute idempotently → persist trace → check limits/cancel → settle.

Supabase: Postgres is source of truth; Auth identity; private Storage with tenant policies; Realtime notifications; pgvector later. Edge Functions handle short webhooks/edge glue, not agent runtime.

Data access: direct client only for safe RLS-protected operations. Sensitive mutations/provider calls through server services. Prefer user JWT/RLS for user-scoped data. Privileged worker credentials are server-only and scope-bound. RLS is mandatory defense in depth.

Reliability: idempotency for run/message/tool/webhook; transactional outbox where dispatch follows DB writes; statuses queued/running/waiting_approval/cancelling/succeeded/failed/cancelled/timed_out; lease/heartbeat; stale recovery; bounded retries; atomic budgets; concurrency caps; redacted correlation logs.

MVP: foundation → Supabase/Auth/RLS → provider connection → model catalog → streaming chat → 2–4 model comparison → bounded agent/read-only tools/approval for side effects → usage, budget and tests.

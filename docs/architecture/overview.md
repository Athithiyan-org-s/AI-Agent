# System Architecture

## High-level
Clients (Web/Desktop/Mobile) use application services and Supabase. Supabase provides PostgreSQL, Auth, Storage, Realtime, RLS, and pgvector. An AI gateway normalizes provider APIs and routes requests. Separate orchestrator/worker services handle durable agent runs, workflows, ingestion, scheduled tasks, and long-running media tasks.

```mermaid
flowchart TD
 Clients[Web / Desktop / Mobile] --> App[Application UI and API]
 App --> Supabase[Supabase Auth, PostgreSQL, Storage, Realtime, RLS]
 App --> Gateway[AI Gateway and Provider Router]
 App --> Orchestrator[Agent and Workflow Orchestrator]
 Gateway --> Cloud[Cloud AI Providers]
 Gateway --> Local[Local AI Gateway]
 Orchestrator --> Tools[Tool Registry and Approval Policy]
 Orchestrator --> Workers[Durable Workers and Queues]
 Supabase --> Vector[pgvector Knowledge Retrieval]
 Workers --> Supabase
```

## Modules
Identity/workspaces; provider connections/model registry; chat; comparison/routing; agent runtime; tools/approvals; agent teams; workflow builder/runtime; knowledge/memory; research/coding/doc/data/creative/audio/video; local AI; integrations/marketplace; analytics/budgets/billing; governance/admin.

## Rules
- Provider-specific code lives behind adapters.
- Capabilities are model-specific and truthful; unsupported features are not faked.
- Secrets remain server-side.
- Tenant access is enforced by application authorization and RLS.
- Agents are bounded, observable, cancellable, budgeted, and permission-scoped.
- Workflow execution is durable server-side; visual editor is not runtime.
- Long-running tasks use workers rather than fragile request timeouts.
- External side effects use approval policies and idempotency where possible.
- Local inference uses a user-configured gateway, separate from Supabase.

## MVP
Responsive web, authentication/workspaces, a few tested provider integrations, model registry, chat/streaming, model comparison, basic agents, limited approved tools, and usage tracking.

Architecture and technology choices must be reviewed before foundation implementation.

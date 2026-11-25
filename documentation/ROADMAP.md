# NEXORA AI Development Roadmap

**Status:** Proposed sequencing; estimates intentionally not committed.

## Phase 1 — Architecture and foundation
Deliverables:
- Product requirements and architecture baseline.
- Repository conventions and isolated development setup.
- Environment template and secret policy.
- Supabase project verification and migration strategy.
- Tenant and authorization design.
- API conventions and dependency policy.
- CI checks and documentation review.

Exit criteria:
- Architecture decisions reviewed.
- Local tools and isolated project environment verified.
- Supabase project identity confirmed before schema changes.
- No secrets committed.
- Initial security and testing approach approved.

## Phase 2 — Core application
Deliverables: Next.js application shell, FastAPI skeleton, Supabase Auth, workspace creation/membership, initial migrations and RLS, API error envelope and tests.

Exit criteria: user can authenticate and create/select a workspace; cross-workspace tests pass; frontend/backend communicate through documented contracts.

## Phase 3 — Multi-provider AI
Deliverables: provider registry, model catalog, adapter contract and first provider, unified chat, streaming, conversation persistence, usage metering, budgets and routing policies.

Exit criteria: supported model completes a chat interaction; streaming, errors and usage are recorded; credentials remain server-side.

## Phase 4 — Agents
Deliverables: agent configuration and versions, runtime, planner/execution state, scoped tools, approval gates, budgets, history and evaluations.

Exit criteria: agent completes an allowed task; unauthorized tools are blocked; failure and cancellation are observable.

## Phase 5 — Workflows
Deliverables: workflow graph model/editor, triggers, actions, conditions, background execution, scheduling, retries, cancellation, approvals and logs.

Exit criteria: versioned workflow executes reliably with tenant isolation.

## Phase 6 — Research and document intelligence
Deliverables: private upload, parsing and ingestion workers, knowledge bases, chunks, embeddings, retrieval and source-grounded answers.

Exit criteria: answers cite retrieved sources accurately; document access is permission-scoped.

## Phase 7 — Integrations and collaboration
Deliverables: integration catalog, OAuth/credential flows, scoped plugin execution, team roles, shared resources, audit and administration.

Exit criteria: integration permissions can be reviewed and revoked; workspace actions are auditable.

## Phase 8 — Commercial and production readiness
Deliverables: plans, subscriptions, billing, usage/cost reconciliation, deployment, CI/CD, monitoring, backup/restore, load and security testing.

Exit criteria: runbooks exist; production security review passes; billing reconciles against provider usage; release gates pass.

## Cross-cutting work
Every phase includes tests, documentation, accessibility, security review, observability and cost controls. Do not defer tenant isolation or secret management.

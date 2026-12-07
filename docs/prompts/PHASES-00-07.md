# Sequential Implementation Prompts — Phases 00–07

Run one phase at a time. Do not paste all phases into an agent at once. Each phase must end with real implementation, progress updates, a commit, and a feature branch/PR when authenticated. Follow AGENTS.md.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## Phase 00 — Repository audit and product discovery

Inspect the repository and Git history without modifying user work. Record current branch, default branch, status, tracked files, workflows, existing conventions, dependencies, environment files, tests, and deployment configuration. Inspect the current runner workflow and preserve it.

Create:

- docs/audit/repository-inventory.md
- docs/audit/product-requirements.md
- docs/audit/mvp-backlog.md
- docs/audit/risks.md

Define users, jobs-to-be-done, top journeys, MVP exclusions, quality attributes, acceptance criteria, and unresolved decisions. Identify secrets or risky configuration without printing secret values. Exit only when the audit is complete.

## Phase 01 — Technology and architecture decisions

Compare at least two credible options for web client, API/server runtime, provider SDK abstraction, durable agent/workflow execution, desktop shell, mobile strategy, UI system, hosting, and observability. Supabase remains the chosen backend.

For each decision, compare developer experience, maturity, ecosystem, security, deployment, cost, performance, and lock-in. Recommend a coherent stack and record ADRs under docs/architecture/adr/. Include local development, staging, and production topology, environment boundaries, data flow, trust boundaries, and migration strategy.

Do not install dependencies yet. Present the recommendation and trade-offs for approval.

## Phase 02 — Project foundation

After stack approval, scaffold only the selected architecture. Add package scripts, strict typing, formatter, linter, environment validation, structured logging, central error handling, health checks, typed configuration, CI validation, and developer setup documentation.

Create safe .env.example. Add no secrets. Preserve the existing runner workflow; adjust it only if necessary and explain the change. Provide reproducible local commands. Check install, lint, typecheck and build where available.

## Phase 03 — Supabase foundation

Configure local and remote environment strategy, migrations, generated database types, auth integration foundations, storage buckets, RLS, and seed data limited to non-sensitive development fixtures. Create initial identity/tenancy tables from docs/architecture/data-model.md.

For every exposed table:

- Enable RLS.
- Write explicit policies for each supported operation.
- Validate membership and role.
- Enforce owner/member/viewer boundaries.
- Deny unauthorized cross-workspace access.
- Review joins, RPCs, views, and storage access.

Do not apply destructive production migrations. Document Supabase setup and migration commands.

## Phase 04 — Authentication and workspaces

Implement signup, login, logout, email verification, password recovery, session refresh, protected routes, user profile, avatar upload, personal workspace, organization creation, invitations, member listing, role assignment, and workspace switching.

Backend must derive caller identity from a verified session. Never trust client-supplied user/workspace IDs alone. Reject unauthorized, expired, and cross-tenant requests. Include clear loading, error, and success states.

## Phase 05 — Application shell and design system

Implement responsive app layout, sidebar, top bar, workspace selector, user menu, theme switching, command palette, notifications foundation, breadcrumbs, navigation guards, reusable components, design tokens, keyboard/focus states, and accessible labels.

Build only real navigable pages/placeholders that are explicitly labeled as not yet implemented. Do not show working-looking controls that are inert. Support desktop, tablet, and mobile breakpoints.

## Phase 06 — Provider gateway

Define typed provider adapter interfaces and a server-side gateway. Implement secure credential references, connection validation, provider health, model discovery interface, normalized chat request/response, streaming, cancellation, error mapping, rate-limit handling, bounded retries, idempotency considerations, usage metadata, and capability declarations.

Start with a small provider set selected in ADRs. Enable real integration only when credentials are configured; do not present mock execution as real. Ensure secrets never reach client logs, browser responses, or telemetry. Document how to add an adapter.

## Phase 07 — Model registry and Model Hub

Build database-backed provider/model records and a model catalog UI. Implement discovery where the provider supports it; otherwise support explicit manual model configuration. Store provider model IDs, capabilities, context limits, modalities, status, pricing snapshots, source, and updated_at.

Add search, filters, favorites, recently used, details, provider status, and access state. Make unsupported capabilities visible. Do not claim a model is callable unless the connection is valid and the model is accessible. Handle stale catalogs and enforce permission boundaries.

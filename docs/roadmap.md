# Product Roadmap
Statuses: Not Started, Planning, In Progress, Implemented, Testing, Verified, Blocked. Verified requires acceptance checks and tests.

## Phase 00 — Repository audit
Complete. Audit docs record remote evidence/limits. No app code/packages/migrations/infra. Runner workflow preserved.

## Phase 01 — Architecture
Design complete; owner approval pending. Proposed Next.js/TypeScript, Supabase, platform-owned AI adapters, custom bounded runtime, Trigger.dev, pnpm/Turborepo, Vitest/Playwright and future Tauri/Expo. Docs include system/provider/agent/worker/client/deployment/Supabase/cost/structure and ADR-001–006. No scaffold.
Exit: owner approves and confirms provider credentials, region, secrets and deployment constraints.

## Phase 02 — Foundation
Blocked pending approval. Scaffold, quality tooling, typed config, logging/errors, health, test harness and instructions. Exit: reproducible setup and clean type/lint/build/test.

## Phase 03 — Supabase
Local/dev/prod, migrations, generated types, storage, Auth, RLS, policy tests, seed. Exit: migrations apply; tenant isolation tests pass.

## Phase 04 — Auth/workspaces
Signup, sessions, recovery, profile, personal workspace, membership, roles, invitations, switching. Exit: permissions verified.

## Phase 05 — App shell/design
Responsive navigation, theme, accessible components, command palette, notifications and page states. Exit: keyboard/accessibility checks.

## Phase 06 — Provider gateway
Adapters, credential refs, connection tests, streaming/errors, retries, usage and capabilities. Exit: mocked contracts and one real provider if credentials exist.

## Phase 07 — Model Hub
Dynamic discovery/manual models, capabilities, filters, favorites, access state, price snapshots. Exit: no fabricated availability.

## Phase 08 — Chat
Persistent chat, streaming/cancel, model switch, files, markdown/code, edit/regenerate, folders/search, usage. Exit: provider E2E and ownership tests.

## Phase 09 — Compare/routing
Parallel calls, partial results, cancellation, latency/usage/cost, policy routing. Exit: failure/budget tests.

## Phase 10 — Agent runtime
Versioned agents, scopes, lifecycle, traces, budgets, retries, timeout/cancel/schedules. Exit: bounded run and trace.

## Phase 11 — Tools/approvals
Typed tools, handlers, grants/risk, previews, approval center/audit. Exit: sensitive action cannot bypass approval.

## Phase 12 — Knowledge/memory
Upload/parse/chunk/embed/pgvector/hybrid retrieval/citations/scoped memory/retention/deletion. Exit: citations and tenant tests.

## Phase 13 — Multi-agent
Delegation, DAG, bounded parallelism, scoped context, synthesis and loop prevention. Exit: traced bounded workflow.

## Phase 14 — Workflow automation
Visual editor, versions, triggers, durable nodes, conditions/loops, approvals, retry/cancel/logs. Exit: interruption recovery verified.

## Phase 15 — Productivity studios
Research, coding, document and data modules. Exit: module E2E and honest capability states.

## Phase 16 — Media
Image/audio/video jobs, assets, status, costs/export. Exit: verified provider paths or unavailable states.

## Phase 17 — Local/hybrid AI
Endpoint validation, discovery, local-only policy and health. Exit: local request and privacy routing verified.

## Phase 18 — Integrations/marketplace
OAuth, webhooks, sync, signed extension metadata and sandbox. Exit: one integration E2E, no unsandboxed untrusted code.

## Phase 19 — Org/analytics/billing
Roles, budgets, usage, dashboards, alerts and payment integration. Exit: usage reconciles; no simulated real payments.

## Phase 20 — Desktop/mobile
Native shells, shared contracts, notifications, local access, files/voice/offline and release pipelines. Exit: target builds/smoke tests.

## Phase 21 — Production readiness
Security/threat tests, RLS/secrets audit, cost abuse, backups, observability, incidents, accessibility, performance, deploy/rollback. Exit: critical/high issues fixed or documented acceptance.

## MVP
Phases 00–09: secure auth/workspaces, Supabase, 2+ verified providers, catalog, streaming chat, compare, usage/cost, accessible UI and core/tenant tests. Bounded agent follows stable provider/chat foundation. Deferred: multi-agent, workflows, knowledge/memory, studios, media, local/hybrid, browser/computer use, integrations, marketplace, org/billing, desktop/mobile.

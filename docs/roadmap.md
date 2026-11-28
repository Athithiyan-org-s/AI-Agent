# Roadmap
Verified requires passing acceptance tests.

## Phase 00 — Repository audit
Complete; docs captured and existing runner workflow preserved.

## Phase 01 — Architecture
Complete; owner approved 2026-11-28. ADR-001–006 accepted.

## Phase 02 — Application foundation
In Progress. Monorepo, Next.js web, shared contracts/UI, health/readiness, Supabase clients, environment example, unit tests, Playwright smoke setup and documentation implemented. GitHub Actions checks (format, lint, typecheck, unit tests, production build) passed on commit de728c63: [run](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46119395372). Remaining: commit a reproducible pnpm lockfile; rerun on the final docs commit. Local execution unavailable.

## Phase 03 — Supabase
Migrations, generated types, Auth/Storage, RLS and pgTAP.

## Phase 04 — Auth/workspaces
Identity, sessions, profiles, workspace membership/roles/invitations.

## Phase 05 — App shell
Responsive navigation, themes, accessibility, notifications.

## Phase 06 — Provider gateway
Adapters, credentials, capability discovery, streaming, usage and errors.

## Phase 07 — Model Hub
Verified catalog, capability filters, favorites and pricing snapshots.

## Phase 08 — Chat
Persistent conversations, streaming/cancel, files, editing and usage.

## Phase 09 — Compare/routing
Parallel calls, partial results, cost/latency and routing policy.

## Phase 10 — Agent runtime
Versioned bounded runs, budgets, traces, retries, cancellation.

## Phase 11 — Tools/approvals
Typed tools, risk/permission grants, human approval and audit.

## Phase 12 — Knowledge/memory
Ingestion, embeddings, retrieval, citations, scoped memory/retention.

## Phase 13 — Multi-agent
Delegation, bounded DAG/parallelism and synthesis.

## Phase 14 — Workflow automation
Visual editor, triggers, durable nodes, retry/approval/recovery.

## Phase 15 — Productivity studios
Research, coding, document and data modules.

## Phase 16 — Media
Image/audio/video jobs and verified provider availability.

## Phase 17 — Local/hybrid AI
Endpoint discovery, local-only routing and privacy policies.

## Phase 18 — Integrations/marketplace
OAuth, webhooks, signed extensions and sandbox.

## Phase 19 — Org/analytics/billing
Roles, budgets, analytics and real billing integration.

## Phase 20 — Desktop/mobile
Tauri/Expo shells, OS integrations and release tests.

## Phase 21 — Production readiness
Security, RLS, costs, backups, observability, accessibility, performance and rollback.

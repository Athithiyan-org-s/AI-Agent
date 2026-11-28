# Roadmap

## Phase 00 — Repository audit
Complete.

## Phase 01 — Architecture
Complete; owner approved 2026-11-28. ADR-001–006 accepted.

## Phase 02 — Application foundation
Complete (foundation). GitHub Actions formatting, lint, typecheck, unit tests and production build passed on commit 1b02c2d5. Lockfile reproducibility gap remains documented.

## Phase 03 — Supabase database/security foundation
In Progress. Added local Supabase configuration, foundational identity/organization/workspace/membership/invitation schema, private helper functions, RLS, private Storage bucket/policies, invitation acceptance RPC, pgTAP security tests, database CI and type integration. CI results pending; no local Docker runtime and no remote database modified.

## Phase 04 — Authentication and workspace application
Signup/login/session UX, secure invitation delivery, workspace API and management UI.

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

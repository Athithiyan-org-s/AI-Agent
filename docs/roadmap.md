# Product Roadmap

## Status vocabulary

- Not Started
- Planning
- In Progress
- Implemented
- Testing
- Verified
- Blocked

A feature is Verified only after its acceptance checks and relevant automated tests pass. This roadmap is the source of truth; keep it updated in every phase PR.

## Phase 00 — Repository audit and product discovery
**Status: Planning artifacts completed; remote commit verification pending.** Audit evidence and limits are recorded in `docs/audit/`. Remote inspection confirmed the foundation branch, open draft PR #1, documented architecture/data model, and runner workflow. Local working-tree state, full tree, package/test/deployment inventory, and workflow execution could not be verified.

Deliverables: inventory, status matrix, requirements, technology trade-offs, architecture review, database/security review, MVP backlog, risk register, and phase report. No application code, packages, migrations, or infrastructure were changed. The runner workflow remains unchanged.

Exit: audit documents are committed to the foundation branch and PR state verified. Stack decisions remain draft for Phase 01.

## Phase 01 — Architecture and stack decisions
Compare client frameworks, server runtime, worker/orchestration options, desktop/mobile strategy, AI SDK/adapter approach, and deployment. Supabase remains mandatory. Record ADRs and explain trade-offs.

Exit: approved stack, diagrams, contracts, environment model, operational cost assumptions.

## Phase 02 — Project foundation
Create the selected app structure, code quality tooling, typed configuration, logging, error handling, health checks, test harness, and developer instructions.

Exit: reproducible local setup, clean type/lint/build/test checks.

## Phase 03 — Supabase foundation
Configure local/dev/prod Supabase environments, migrations, generated types, storage buckets, Auth integration, RLS baseline, policy tests, and seed strategy.

Exit: migrations apply cleanly; RLS tests prove tenant isolation.

## Phase 04 — Authentication and workspaces
Signup/sign-in/sign-out, recovery, profile, personal workspace, organization, members, invitations, roles, workspace switching, and protected server operations.

Exit: auth and all workspace permission paths verified.

## Phase 05 — Application shell and design system
Responsive navigation, theme, component system, accessibility, command palette, notifications, workspace switcher, and page states.

Exit: responsive shell with keyboard and accessibility checks.

## Phase 06 — Provider gateway
Provider adapter contract, secure credential references, connection tests, normalized streaming, error mapping, retries, usage metadata, and capability declarations. Start with a small verified set of providers.

Exit: mocked adapter tests plus at least one real provider integration when credentials exist.

## Phase 07 — Model registry and Model Hub
Dynamic discovery where supported, manual custom models, model capability metadata, filters, favorites, provider status, and pricing snapshots.

Exit: catalog shows connection/access state accurately; no fabricated model availability.

## Phase 08 — AI Chat
Persistent conversations/messages, streaming, cancellation, model switching, files, markdown/code, regenerate/edit, folders, search, and usage.

Exit: end-to-end chat with at least one connected provider and ownership tests.

## Phase 09 — Multi-model comparison and routing
Parallel model calls, side-by-side streams, cancellation, latency/usage/cost, user rating, optional judge, and policy-based routing.

Exit: partial failures and budget controls are tested.

## Phase 10 — Agent Studio and runtime
Versioned agents, objectives, instructions, tool/knowledge scope, execution lifecycle, traces, budgets, retries, timeouts, cancellation, and schedules.

Exit: bounded agent task completes using verified tools and produces a durable trace.

## Phase 11 — Tool registry and approvals
Typed tool definitions, handlers, permissions, risk levels, approval center, action previews, audit events, and execution policy.

Exit: protected actions cannot run without required approval; permissions are enforced server-side.

## Phase 12 — Knowledge and memory
Uploads, parsing, chunking, embeddings, pgvector, hybrid retrieval, citations, personal/workspace/agent memory, retention, and deletion.

Exit: answers cite retrieved sources and tenant isolation is tested.

## Phase 13 — Multi-agent teams
Planner/coordinator/delegation, task DAG, bounded parallelism, shared scoped context, inter-agent messages, synthesis, and loop prevention.

Exit: sample multi-agent workflow completes within limits with traceability.

## Phase 14 — Workflow automation
Visual editor, versioned definitions, triggers, durable backend execution, conditions, loops, AI/agent/tool nodes, approvals, retries, cancellation, and logs.

Exit: published workflow runs reliably and resumes/retries after worker interruption.

## Phase 15 — Productivity modules
Research, coding, document, and data modules using shared services and real provider operations.

Exit: module-specific end-to-end tests and clear capability/error states.

## Phase 16 — Creative, audio, and video
Provider-capability-aware image/audio/video interfaces, jobs, assets, status, costs, and export.

Exit: each exposed operation has a verified provider path or is clearly marked unavailable.

## Phase 17 — Local AI and hybrid routing
Local gateway integration, endpoint validation, model discovery, local-only policy, routing preferences, and health status.

Exit: local request succeeds against a configured local runtime; privacy routing is testable.

## Phase 18 — Integrations and marketplace foundations
OAuth connectors, webhook framework, sync jobs, integration management, signed/versioned extension metadata, review and permission policies.

Exit: one useful integration works end to end; untrusted extension code cannot execute unsandboxed.

## Phase 19 — Organization, analytics, and billing
Roles, budgets, usage aggregation, cost dashboards, alerts, subscription abstractions, and payment-provider integration planning.

Exit: analytics reconcile to persisted usage events; billing actions are not simulated as real payments.

## Phase 20 — Desktop and mobile clients
Choose platform-specific shells, shared contracts, notifications, secure local access, camera/files, offline behavior where needed, and release pipelines.

Exit: build and smoke tests on supported target platforms; no platform called complete without verification.

## Phase 21 — Security audit and production readiness
Threat modeling, penetration-oriented tests, RLS audit, secrets audit, cost/abuse protections, backups, observability, incident playbooks, accessibility, performance, deployment, and rollback.

Exit: critical/high issues resolved or explicitly accepted with owner and mitigation; production checklist signed off.

## MVP definition

The first usable MVP is Phases 00–09 at minimum, with:
- Secure authentication and workspaces
- Supabase-backed persistence
- Two or more genuinely working provider integrations, subject to credentials
- Dynamic/manual model catalog
- Streaming chat
- Model comparison
- Basic usage and cost accounting
- Accessible responsive UI
- Tests for tenant isolation and core flows

Do not start building every advanced module before the MVP foundation is stable.

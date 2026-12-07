# ThinkFrame product roadmap

Status values: Not Started / Planning / In Progress / Implemented / Testing / Verified / Blocked.

The [mandatory technology stack](architecture/TECH_STACK_FINAL.md) and [ADR-008](architecture/adr/ADR-008-mandatory-polyglot-stack.md) govern every phase. Phase numbers follow the [prompt-stage checklist](PROMPT-STAGE-CHECKLIST.md); both roadmap filename variants are synchronized. The former differently numbered outline is superseded.

## Phase 00–21 implementation requirements

- Phase 00 — Audit: Inventory actual Git branches, implementation, dependencies, security and test evidence; retain history.
- Phase 01 — Architecture: Adopt the mandatory stack and ADR-008, document interfaces and trust boundaries; no substitute technologies.
- Phase 02 — Foundation: Next.js/React/TypeScript/JavaScript, Python/FastAPI/Pydantic, shared contracts, pinned tooling, Docker and GitHub Actions.
- Phase 03 — Database: Supabase/PostgreSQL/SQL, Auth, RLS, Storage, migrations, generated types and pgvector ownership; test tenant isolation.
- Phase 04 — Authentication and workspaces: Python domain services, Supabase identity/RLS, Next.js session BFF; migrate legacy logic with contract and rollback parity.
- Phase 05 — Shell and dashboard: Next.js/React/TypeScript accessible UI, authenticated Python dashboard reads, real metrics and responsive/browser acceptance.
- Phase 06 — Provider gateway: Python Gemini-only BYOK, encrypted user-owned keys, strict-free eligibility, quota, discovery, streaming, health and usage; Go/gRPC ingress contract and implementation after Python parity. No 200+ model target or other hosted providers.
- Phase 07 — Model Hub: Python Gemini registry and TypeScript UI; only validated models available to the user's own connection; truthful capabilities.
- Phase 08 — Chat: Python conversation engine and streaming, Gemini BYOK, PostgreSQL persistence and Next.js UI; cancellation/reconnect.
- Phase 09 — Comparison and routing: Python routing and bounded comparison of eligible Gemini models; Go high-concurrency ingress; no alternate hosted provider.
- Phase 10 — Agent Studio: Python custom bounded agent engine and agent SDKs, persisted plans/steps, budgets, approvals, cancellation and workers.
- Phase 11 — Tools and approvals: Python policy and approval engine; Rust isolated execution with least privilege, resource/network/filesystem limits and escape tests.
- Phase 12 — Knowledge and memory: Python ingestion/embeddings and SQL/pgvector scoped retrieval, citations, retention/deletion and durable jobs.
- Phase 13 — Multi-agent teams: Python/LangGraph and custom orchestration, bounded DAG, independent authorization, budget and recovery tests.
- Phase 14 — Workflows: Python/Go workers, Redis cache/dispatch, PostgreSQL authoritative fenced queue/outbox; React editor and restart recovery.
- Phase 15 — Productivity: Python research/coding/document/data services, React/TypeScript UI and Rust isolation; reuse authorized tools and memory.
- Phase 16 — Media: Python capability-gated media jobs, Python/Go workers, Rust isolation; no unsupported Gemini functions or hidden provider fallback.
- Phase 17 — Local AI, training and GPU: C++/Python llama.cpp and PyTorch inference, Python PyTorch/Transformers training, C++/NVIDIA CUDA GPU execution; isolated CPU/GPU builds, data permissions and privacy.
- Phase 18 — Integrations and marketplace: Python integration services and workers, Go ingress, Rust sandbox, encrypted credentials and scoped OAuth.
- Phase 19 — Business and analytics: Python/SQL domain and usage services, Redis cache, Go ingress limits, Next.js dashboards; no payment without approval.
- Phase 20 — Native clients: Tauri/TypeScript/Rust desktop; Swift/SwiftUI Apple; Kotlin/Jetpack Compose Android; versioned API and actual platform builds.
- Phase 21 — Production and security: Docker, Terraform/HCL, Bash/YAML and GitHub Actions; all mandatory layers verified, security/performance/restore and approved rollout.

## MVP and final target

Phases 01–10 establish the web and Python/Gemini core. Every named final-stack component is required in its assigned phase, not necessarily in the MVP. Preserve Phase 04/05 release gates and existing implementation evidence. No phase completion is implied by documentation.

## Historical status and evidence

Earlier multi-provider and optional-stack proposals are superseded; the following evidence remains historical and phase statuses are unchanged.

## Definition of Done

Real implementation, tests, relevant build/lint checks, verified functionality, docs updated, and limitations recorded.

# Roadmap

00 Repository audit — Complete.
01 Architecture — Complete; approved 2026-11-28.
02 Application foundation — Complete; application CI passed.
03 Supabase DB/security — **Complete.** Hosted project ACTIVE_HEALTHY/Postgres 17.12; migrations 001–008 recorded/applied; six public tables RLS enabled and forced; grants/policies/constraints/indexes, private Storage and audit foundation verified. Remote synthetic tenant tests passed and rolled back; hosted types generated. See [Phase 03 hosted report](PHASE03_HOSTED_IMPLEMENTATION.md).
04 Authentication/workspaces — **Partially complete.** Hosted migrations 004 and 009–014 applied. Signup/sign-in/callback, verification resend, recovery/reset, profile/avatar, workspaces, settings, membership roles, invitation lifecycle, audit, digest-only tokens, rotation, durable expiry and DB resend cooldown implemented. Public privileged RPCs are SECURITY INVOKER wrappers; private SECURITY DEFINER implementations have empty search paths and constrained grants. Hosted RLS/RPC checks passed; security and health advisors have zero findings. Application CI and Database CI passed on source snapshot 6f28473 (runs 46139799192 and 46139799244). Application CI includes 38 unit tests and 5 Playwright browser smoke tests; Database CI includes migration replay, DB lint, pgTAP and generated-type/application type-check. Live hosted Auth/SMTP, real Resend delivery and account-to-account browser journeys remain unverified. Vercel deployment is deferred by owner for the final hosting pass.
05 App shell/design system — **Partially complete under owner-approved sequencing exception.** Shell implementation and 61 unit tests exist; on remediation commit `5cdbe84` format/lint/typecheck, 61 unit tests, build, and all 6 Playwright smoke tests passed; database CI also passed on that SHA (a parallel DB run had an environment port collision). Authenticated responsive checks at six widths and rendered accessibility/contrast verification remain outstanding. Authenticated responsive checks at six widths and rendered accessibility/contrast verification remain outstanding. See `docs/PHASE05_IMPLEMENTATION.md`.
06 Provider gateway — In Progress (see [consolidated report](PHASE06_CONSOLIDATED_IMPLEMENTATION.md)).
07 Model Hub — In Progress; read-only Python registry and authenticated browser verified, full product requirements remain.
08 Chat — In Progress; durable offline Chat accepted, full product requirements and live inference remain.
09 Compare/routing — In Progress; durable offline comparison accepted, full metrics/evaluation requirements remain.
10 Agent runtime — In Progress; bounded plan candidate exists, full runtime and Agent Studio remain.
11 Tools/approvals — Not Started.
12 Knowledge/memory — In Progress; durable knowledge application candidate under repair.
13 Multi-agent — Not Started.
14 Workflow automation — Not Started.
15 Productivity studios — Not Started.
16 Media — Not Started.
17 Local/hybrid AI — Not Started.
18 Integrations/marketplace — Not Started.
19 Org/analytics/billing — Not Started.
20 Desktop/mobile — Not Started.
21 Production readiness — Not Started.

Track detailed prompt status in [docs/PROMPT-STAGE-CHECKLIST.md](PROMPT-STAGE-CHECKLIST.md).

Phase 05 acceptance CI found a Prettier parse error in the axe test before browser tests. Fixed in `f1f4b0a80bcd405d18732371861d6005e6eb3f91`; final run pending.

CI security refinement: local Supabase startup output is suppressed to avoid printing generated service keys, and the ephemeral anon/service keys and generated E2E password are masked in GitHub Actions logs. No secrets are committed.

## Authenticated E2E remediation update

The first full CI browser execution exposed a real public-environment bundling defect: the client helper passed the complete `process.env` object to validation, preventing Next.js from statically replacing `NEXT_PUBLIC_*` variables in the client bundle. The authenticated browser therefore displayed a missing Supabase configuration alert and all login-dependent scenarios failed before authentication. Fixed in `env.ts` by referencing each public variable directly, with a regression unit test. Re-run CI on the fix commit is required before acceptance. Responsive and axe tests did not reach their intended authenticated states in the failed run; no responsive/accessibility pass is claimed.

Latest Application CI was blocked during Supabase CLI setup by a GitHub API rate limit. The workflows have been updated to use `supabase/setup-cli@v3` with `v2.stable` (fixed CLI major) to avoid the `latest` GitHub-release lookup. Re-run CI on the workflow-fix SHA remains pending.

## Python-first architecture transition

The owner has approved Python/FastAPI as the target backend and Python as
the agent/runtime language. TypeScript remains the web UI/BFF and legacy
backend until migrated. Supabase, SQL migrations and security policies are
retained. The migration is a cross-cutting implementation track, not a
claim that existing phases passed.

See [migration stages and gates](architecture/PYTHON_FIRST_MIGRATION.md).
The first slice adds a private core API and opt-in read-only profile route.
Go, Rust, C++/CUDA, native clients and infrastructure are required, staged by the Phase 00–21 acceptance order.

Python migration slice two: opt-in authenticated workspace reads, shared
identity verification and disposable two-account Auth/RLS integration CI
are implemented in the draft. Verification remains in progress; Phase
04/05 release gates are unchanged and no AI execution or hosted schema
changes are included.

Python migration slice three: optional profile updates and atomic
organization/workspace provisioning using the existing RLS and RPC
contracts, with separate default-off write activation and disposable
two-user mutation acceptance tests. Implemented in draft; verification
pending. Phase 04/05 hosted and integrated release gates are unchanged.

Phase 05 consolidation remediation: PR #45 previously passed 19 of 21
browser tests; candidate fixes address the inert command trigger test
and accessible visible-label spacing. Exact-head application and database
CI must pass before merge consideration. Live acceptance remains open.

## Product requirements addendum

See the [competitor-gap requirements and existing issue crosswalk](product/COMPETITOR_GAP_REQUIREMENTS.md). Proposed requirements remain subject to owner review; phase statuses and implementation ownership are not changed by this link.

## Consolidated Phase 06 candidate

Phase 06 is in progress. See [6.1–6.12 crosswalk](PHASE06_CONSOLIDATED_IMPLEMENTATION.md)
for consolidated implementation and evidence. Phase 04/05 final acceptance
remains deferred until after Phase 21 implementation. Live strict-free
execution, complete CI and production release gates remain open.

Phase 06 scoped quota and bounded recovery follow-up: implementation
candidate on PR #72, with exact-head CI pending. No live execution,
hosted migration or scheduler activation is authorized. The provider
scope is not a claim of verified free model availability.

## ThinkFrame product name and visual identity

The ThinkFrame product rename and web branding are implemented in a dedicated
review branch. See
[ThinkFrame brand assets and acceptance criteria](product/THINKFRAME_BRAND.md).
Application CI and rendered visual acceptance are required before release. No
phase completion statuses or backend migration gates change.

## Python provider gateway checkpoint

Checkpoint 02 is integrated at `0be496fe6122b858021f48f8299583f5e351db94`
with all four exact-head hosted workflows green, including the 16 dedicated
web-to-core discovery acceptance tests. See the
[checkpoint 03 candidate report](migration/CHECKPOINT03_PROVIDER_GATEWAY.md) for follow-up status.
Checkpoint 03 adds provider-neutral contracts, a common discovery registry,
bounded text stream decoding and synthetic-only offline inference tests.
This is not a live execution grant or Phase 06 acceptance. Phase 04 hosted
Auth/email acceptance and Phase 05 release requirements remain open.

## Strict-free quota lifecycle candidate

Checkpoint 03 passed all four exact-head hosted workflows at `4a3b286f`.
Checkpoint 04 extends the existing PostgreSQL reservation lifecycle and
adds a fail-closed Python policy boundary. See the
[checkpoint 04 report](migration/CHECKPOINT04_EXECUTION_POLICY.md) for implementation and verification status.
No live inference is authorized; durable recovery scheduling and verified
credential provenance remain separate acceptance gates.

## Phase 06 routing and health candidate

Remaining Phase 04/05 final acceptance is deferred until after Phase 21
implementation by owner direction. Phase 06 is in progress: compatible
strict-free routing and account health/cooldown logic are implemented in
stacked offline candidates. See [routing](PHASE06_ROUTING_PLAN.md) and
[health](PHASE06_PROVIDER_HEALTH.md). Production persistence, trusted
observations, live inference and release verification remain pending.

## Durable provider health storage

See [durable provider health](PHASE06_DURABLE_PROVIDER_HEALTH.md) for the
revision-checked store, concurrency and restart evidence. The combined
candidate preserves the #73 single-read reconciliation of ambiguous writes;
no replay or live probing is enabled.

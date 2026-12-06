# Product Roadmap

## Current Phase 06 scope — Gemini only

The owner narrowed Phase 06 to one eligible Gemini text model with
user-provided API keys (BYOK). The previous bulk-model and multi-provider
implementation target is retired. Existing adapters and historical
verification evidence are preserved, not additional acceptance gates.
Use the [revised Phase 06 prompt](prompts/phases-00-06.md#06-gemini-provider-engine-byok),
[implementation roadmap](requirements/ai-model-integration/10-implementation-roadmap.md)
and [acceptance criteria](requirements/ai-model-integration/09-testing-and-acceptance.md).
Strict free-only execution, tenant isolation, secure credentials and
full integration verification remain mandatory. Phase 06 remains in
progress; this scope change is not evidence of completed implementation.

Status values: Not Started / Planning / In Progress / Implemented / Testing / Verified / Blocked.

0. Planning and architecture — inspect repo, choose stack, MVP, risks, decisions.
1. Project foundation — structure, tooling, environment validation, lint/test/build, logging, routing.
2. Supabase — migrations, types, initial schemas, RLS, storage policies.
3. Auth/workspaces — auth, profile, personal/org workspace, members, roles.
4. UI design system — responsive shell, components, accessibility, themes.
5. Dashboard — real data, quick actions, recent activity, usage.
6. Provider engine — adapters, credentials, streaming, errors, usage.
7. Model hub — discovery, search, filters, favorites, custom endpoints.
8. Chat — conversations, streaming, attachments, tools, message actions.
9. Model comparison — 2–4 parallel models, metrics, evaluation, synthesis.
10. Agent Studio — bounded runtime, traces, budgets, pause/cancel.
11. Tool registry/approval — schemas, scopes, risk, approval center, audit.
12. Knowledge/memory — ingestion, chunking, embeddings, retrieval, citations.
13. Multi-agent teams — task graph, dependencies, parallelism, synthesis.
14. Workflow automation — visual editor, durable runtime, triggers, retries, logs.
15. Research/coding/doc/data modules — specialized real capabilities.
16. Creative/audio/video — capability-gated features.
17. Local AI/hybrid routing — local gateways, privacy and health.
18. Integrations/marketplace — OAuth connectors, webhooks, package safety.
19. Business/analytics — teams, budgets, usage, governance, billing.
20. Desktop/mobile — clients and native features.
21. Security/production — audit, threat tests, monitoring, recovery, release gates.

## MVP

Phases 1–10 with limited tested providers and tools. Defer marketplace, media, mobile and complex workflow features until core reliability.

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
07 Model Hub — Not Started.
08 Chat — Not Started.
09 Compare/routing — Not Started.
10 Agent runtime — Not Started.
11 Tools/approvals — Not Started.
12 Knowledge/memory — Not Started.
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
Go, Rust, C++/CUDA, native clients and infrastructure choices are staged
according to need and the existing Phase 00–21 acceptance order.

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

Phase 06 Gemini-specific authorization and scoped ledger candidate:
independent, expiring billing evidence, metadata-only catalog identities,
shared quota bookkeeping, and conservative unknown-cost handling. CI
verification and hosted/live acceptance remain outstanding.

The Gemini-specific suite passed disposable database CI (276 assertions
in the prior candidate) and Python Core CI. The reconciliation retains
canonical caller-scoped usage and requires fresh integrated CI.

Phase 06 scoped runtime rehearsal: selected-target token ceilings,
atomic scoped reserve/claim, conservative unknown-cost settlement,
redacted attempt timing and Gemini durable health support. Fresh CI
required. Production inference and live health monitoring stay off.

Phase 06 runtime credential broker candidate: private Gemini-only atomic
claim and Vault release, short leases, redacted audit, separate default-off
SQL connector. Prior integrated CI is green; new database tests and full
CI remain required. Live inference remains disabled.

Phase 06 claim-bound Gemini streaming candidate: scoped reserve,
atomic credential claim, bounded HTTP/SSE lifecycle with lease and
cancellation, conservative unknown-cost accounting. Mock transport
only; production dispatch remains disabled pending separate acceptance.

Phase 06 Gemini-only BYOK candidate: authenticated connection settings,
private Vault write broker, owner/workspace/model binding, replacement
and disconnect, redacted status and scoped claim protection. Fresh CI
and hosted configuration are required; credential storage remains
pending verification and inference remains disabled.

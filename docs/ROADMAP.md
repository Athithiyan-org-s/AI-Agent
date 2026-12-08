# Product Roadmap

Status values: Not Started / Planning / In Progress / Implemented / Testing / Verified / Blocked.

0. Planning and architecture — inspect repo, choose stack, MVP, risks, decisions.
1. Project foundation — structure, tooling, environment validation, lint/build, logging, routing.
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
21. Security/production — audit, threat mitigation, monitoring, recovery, release gates.

## MVP

Phases 1–10 with limited supported providers and tools. Defer marketplace, media, mobile and complex workflow features until core reliability.

## Definition of Done

Real implementation of all phase functionality, relevant build/lint checks where available, documentation, and recorded limitations.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

Historical status entries below remain evidence of earlier work; outstanding verification is tracked separately from implementation.

# Roadmap

00 Repository audit — Complete.
01 Architecture — Complete; approved 2026-11-28.
02 Application foundation — Complete; application CI passed.
03 Supabase DB/security — **Complete.** Hosted project ACTIVE_HEALTHY/Postgres 17.12; migrations 001–008 recorded/applied; six public tables RLS enabled and forced; grants/policies/constraints/indexes, private Storage and audit foundation verified. Remote synthetic tenant tests passed and rolled back; hosted types generated. See [Phase 03 hosted report](PHASE03_HOSTED_IMPLEMENTATION.md).
04 Authentication/workspaces — **Partially complete.** Hosted migrations 004 and 009–014 applied. Signup/sign-in/callback, verification resend, recovery/reset, profile/avatar, workspaces, settings, membership roles, invitation lifecycle, audit, digest-only tokens, rotation, durable expiry and DB resend cooldown implemented. Public privileged RPCs are SECURITY INVOKER wrappers; private SECURITY DEFINER implementations have empty search paths and constrained grants. Hosted RLS/RPC checks passed; security and health advisors have zero findings. Application CI and Database CI passed on source snapshot 6f28473 (runs 46139799192 and 46139799244). Application CI includes 38 unit tests and 5 Playwright browser smoke tests; Database CI includes migration replay, DB lint, pgTAP and generated-type/application type-check. Live hosted Auth/SMTP, real Resend delivery and account-to-account browser journeys remain unverified. Vercel deployment is deferred by owner for the final hosting pass.
05 App shell/design system — **Partially complete under owner-approved sequencing exception.** Shell implementation and 61 unit tests exist; on remediation commit `5cdbe84` format/lint/typecheck, 61 unit tests, build, and all 6 Playwright smoke tests passed; database CI also passed on that SHA (a parallel DB run had an environment port collision). Authenticated responsive checks at six widths and rendered accessibility/contrast verification remain outstanding. Authenticated responsive checks at six widths and rendered accessibility/contrast verification remain outstanding. See `docs/PHASE05_IMPLEMENTATION.md`.
06 Provider gateway — In Progress (draft catalog discovery and strict-free deny policy; inference disabled; see [Phase 06 report](PHASE06_PROVIDER_GATEWAY.md)).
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

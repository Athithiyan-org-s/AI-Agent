# Prompt Stage Checklist

This is the source-of-truth checklist for the sequential implementation prompts in docs/prompts/. Update this file whenever a stage changes status or a new stage prompt is issued. Do not mark a stage complete merely because code exists: use CI, tests, target-environment verification, and the phase acceptance criteria.

**Current hand-off:** Phase 04 live hosted authentication/email acceptance remains outstanding. The owner explicitly authorized Phase 05 development as a sequencing exception; keep Phase 04 partially complete and track Phase 05 separately. Vercel deployment is explicitly deferred by the owner for a later hosting pass.

| Stage | Prompt / workstream | Status | Exit condition / note |
|---|---|---|---|
| 00 | Repository audit and product discovery | [x] Complete | Audit, requirements, backlog, and risk records committed |
| 01 | Technology and architecture decisions | [x] Complete | Owner-approved ADRs recorded on 2026-11-28 |
| 02 | Project foundation | [x] Complete | Foundation implemented; application CI passed |
| 03 | Supabase database foundation and security | [x] Complete | Hosted project ACTIVE_HEALTHY/Postgres 17.12; migrations 001–008 applied; six public tables have RLS enabled and forced; grants, policies, Storage and synthetic remote tenant checks verified; hosted types generated. See docs/PHASE03_HOSTED_IMPLEMENTATION.md. |
| 04 | Authentication and workspace management | [~] Partially complete | Hosted migrations 004 and 009–014 applied. Signup/sign-in/callback, verification resend, password recovery/reset, profile/avatar, personal/organization workspaces, settings, memberships, invitation lifecycle, audit history, token digest/rotation, durable expiry, and database resend cooldown are implemented. Hosted RPC privilege/search-path checks, synthetic invitation tests (rolled back), security/health advisors, and hosted RLS checks passed. Application CI passed on code snapshot 6f28473: format, lint, typecheck, 38 unit tests, production build and 5 Playwright browser smoke tests (run 46139799192). Database CI passed on the same snapshot (run 46139799244): migration replay, DB lint, pgTAP, type generation and generated-type/application typecheck. Remaining: deployed HTTPS app and runtime config; hosted Auth Site URL/redirect allow-list/email confirmation/Auth SMTP; separate Resend invitation delivery; live controlled-inbox signup/confirmation/login/recovery and invitation acceptance/rejection/expiry/cooldown/tenant-role journeys. Vercel is deferred by owner; no hosting deployment has been created. |
| 05 | Application shell and design system | [~] Partially complete (sequencing exception) | Shell components and 61 unit tests committed. On remediation commit `5cdbe84`, format/lint/typecheck, 61 unit tests, production build and 6 Playwright smoke tests passed; database CI passed. One duplicate DB run had a port collision. Authenticated browser/responsive verification at six viewports and automated accessibility/contrast checks remain outstanding. Phase 04 remains partially complete. See docs/PHASE05_IMPLEMENTATION.md. |
| 06 | Provider gateway | [ ] Not started | |
| 07 | Model registry and Model Hub | [ ] Not started | |
| 08 | AI chat | [ ] Not started | |
| 09 | Model comparison and AI routing | [ ] Not started | |
| 10 | Agent runtime | [ ] Not started | |
| 11 | Tool registry and approvals | [ ] Not started | |
| 12 | Knowledge base and memory | [ ] Not started | |
| 13 | Multi-agent teams | [ ] Not started | |
| 14 | Workflow automation | [ ] Not started | |
| 15 | Productivity studios | [ ] Not started | |
| 16 | Creative media | [ ] Not started | |
| 17 | Local and hybrid AI | [ ] Not started | |
| 18 | Integrations and marketplace | [ ] Not started | |
| 19 | Organization, analytics, and billing | [ ] Not started | |
| 20 | Desktop and mobile clients | [ ] Not started | |
| 21 | Production readiness | [ ] Not started | |

## Status legend

- [x] Complete: all acceptance criteria are implemented, tested, and verified.
- [~] In progress / partially verified: work or one verification layer is complete, but one or more exit conditions remain open.
- [ ] Not started: no implementation work has been accepted for the stage.
- [!] Blocked: a specific external dependency or approval prevents progress; describe the blocker.

## Operating rules

1. Issue and execute one phase prompt at a time.
2. Keep docs/roadmap.md, docs/PROGRESS.md, and this checklist consistent.
3. Distinguish CI test databases from the connected hosted Supabase project.
4. Do not require the owner to use a local terminal, CLI, or Docker. Use GitHub Actions and connected remote integrations where available.
5. Never claim hosted deployment, external email delivery, or production readiness without direct verification.
6. Do not start the next phase until the current phase's exit criteria are met or the owner explicitly accepts a documented deferral.


Phase 05 follow-up: CI successfully initialized disposable Supabase and synthetic user, but formatting/parser failed before test execution. The TypeScript axe-test syntax was fixed in `f1f4b0a80bcd405d18732371861d6005e6eb3f91`; final CI evidence is pending.


CI security refinement: local Supabase startup output is suppressed to avoid printing generated service keys, and the ephemeral anon/service keys and generated E2E password are masked in GitHub Actions logs. No secrets are committed.


## Authenticated E2E remediation update

The first full CI browser execution exposed a real public-environment bundling defect: the client helper passed the complete `process.env` object to validation, preventing Next.js from statically replacing `NEXT_PUBLIC_*` variables in the client bundle. The authenticated browser therefore displayed a missing Supabase configuration alert and all login-dependent scenarios failed before authentication. Fixed in `env.ts` by referencing each public variable directly, with a regression unit test. Re-run CI on the fix commit is required before acceptance. Responsive and axe tests did not reach their intended authenticated states in the failed run; no responsive/accessibility pass is claimed.

Latest Application CI was blocked at Supabase CLI installation by a GitHub API rate limit (`setup-cli@v1` resolving `latest`). Both workflows now use `setup-cli@v3` with `v2.stable` to avoid the GitHub release lookup and pin the CLI major; rerun verification is pending.

# Prompt Stage Checklist

This is the source-of-truth checklist for the sequential implementation prompts in docs/prompts/.
Update this file whenever a stage changes status or a new stage prompt is issued. Do not mark a stage complete merely because code exists: use CI, tests, target-environment verification, and the phase acceptance criteria.

**Current hand-off:** Phase 04 completion and hosted authentication/email verification. Phase 05 must not begin until Phase 04's acceptance gate is closed.

| Stage | Prompt / workstream | Status | Exit condition / note |
|---|---|---|---|
| 00 | Repository audit and product discovery | [x] Complete | Audit, requirements, backlog, and risk records committed |
| 01 | Technology and architecture decisions | [x] Complete | Owner-approved ADRs recorded on 2026-11-28 |
| 02 | Project foundation | [x] Complete | Foundation implemented; application CI passed |
| 03 | Supabase database foundation and security | [x] Complete | Hosted project ACTIVE_HEALTHY/Postgres 17.12; migrations 001,002,003,005,006,007,008 applied; six public tables have RLS enabled and forced; grants, policies, Storage and synthetic remote tenant checks verified; hosted types generated. See docs/PHASE03_HOSTED_IMPLEMENTATION.md. |
| 04 | Authentication and workspace management | [~] In progress | Hosted migrations 004 and 009–014 applied; invitation RPC hardening, durable expiry, audit event, token rotation and resend cooldown verified remotely; hosted security advisor clear. Application CI passed on 3852dbc, including format, lint, typecheck, expanded auth/invitation/protected-layout unit tests and production build. Database CI passed migration replay, lint, 63 pgTAP assertions, type generation and typecheck on 1cf3ea8; no SQL or migration changes followed that database run. Remaining: live hosted signup/confirmation/login/recovery, real SMTP/Resend delivery, live invite acceptance/rejection, and browser tenant/role journeys using a deployed application and controlled test inbox. |
| 05 | Application shell and design system | [ ] Not started | Start only after Phase 04 acceptance |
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

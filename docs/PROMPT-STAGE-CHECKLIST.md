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
| 04 | Authentication and workspace management | [~] In progress | Hosted migrations 004 and 009–014 applied; invitation RPC hardening, durable expiry, audit event, token rotation and resend cooldown verified remotely; hosted security advisor clear. Application CI and Database CI passed on branch-head snapshot f24526d (runs 46135912666 and 46135912662); the database run replayed migrations and completed lint, pgTAP, type generation and typecheck on a disposable Supabase stack. Documentation-only commits after f24526d have separate CI runs that must pass for the current PR head before merge. Remaining: configure a deployed app and production environment, hosted Auth Site URL/redirect allow-list and email confirmation, Auth SMTP, Resend invitation delivery, then live signup/confirmation/login/recovery, invitation acceptance/rejection, and browser tenant/role journeys with controlled test accounts. No application deployment workflow is currently present. |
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

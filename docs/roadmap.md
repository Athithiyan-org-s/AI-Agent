# Roadmap

00 Repository audit — Complete.
01 Architecture — Complete; approved 2026-11-28.
02 Application foundation — Complete; application CI passed.
03 Supabase DB/security — **Partially Complete.** Hosted project verified ACTIVE_HEALTHY/Postgres 17.12. Applied foundation migrations 001, 002, 003, 005 and 006; five application tables have RLS enabled and forced, policies/grants/indexes/constraints verified; private workspace Storage bucket verified; hosted types generated. Remaining: hosted tenant runtime tests, audit infrastructure, review intentional invitation RPC advisor warning. See [Phase 03 hosted report](PHASE03_HOSTED_IMPLEMENTATION.md).
04 Authentication/workspaces — In Progress. Application auth/workspace foundation is in branch; hosted migration 004 intentionally not applied during Phase 03. Hosted Auth/SMTP, invitation UX and deeper security E2E remain.
05 App shell — Not Started; blocked on Phase 04 acceptance.
06 Provider gateway — Not Started.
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

# Roadmap

00 Repository audit — Complete.
01 Architecture — Complete; approved 2026-11-28.
02 Application foundation — Complete; application CI passed.
03 Supabase DB/security — **Complete.** Hosted project ACTIVE_HEALTHY/Postgres 17.12. Phase 03 migrations 001,002,003,005,006,007,008 applied; six public tables RLS enabled/forced; policies/grants/constraints/indexes, private Storage and audit foundation verified. Remote synthetic tenant tests passed and rolled back; hosted types generated. See [Phase 03 report](PHASE03_HOSTED_IMPLEMENTATION.md).
04 Authentication/workspaces — In Progress. Hosted migrations 004 and 009–014 applied. Auth/profile/workspace/settings, invitation resend/reject, expiry persistence, token rotation, database resend cooldown, audit logging, and persisted theme preference are implemented. Public privileged RPCs now use SECURITY INVOKER wrappers; private SECURITY DEFINER implementations have empty search paths and restricted grants. Hosted Supabase security advisor currently has zero findings. Application CI passed; Database CI migration/reset/lint passed but pgTAP needs a rerun after correcting malformed assertions and the stale org-RPC expectation. Hosted Auth/SMTP E2E and real email delivery remain unverified.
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

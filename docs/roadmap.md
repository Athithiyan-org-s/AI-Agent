# Roadmap

00 Repository audit — Complete.
01 Architecture — Complete; approved 2026-11-28.
02 Application foundation — Complete; application CI passed.
03 Supabase DB/security — CI complete: migration reset, lint, 40 pgTAP assertions, generated types, and typecheck passed. **Hosted deployment pending:** the connected hosted project had zero public tables and no recorded migrations when inspected on 2026-11-28.
04 Authentication/workspaces — In Progress. Implemented SSR signup/login/verification resend/callback/recovery/reset, protected routes/session refresh, atomic personal provisioning, organization RPC, profile/preferences and private avatar APIs, workspace switcher, member/role UI/API, secure invitations with create/list/revoke/accept, optional Resend provider, and audit events. Application CI 46126929475 passed. Database CI 46126929465 passed migration reset, lint, 44 pgTAP assertions, generated types and typecheck. Remaining: apply and verify schema on hosted Supabase, hosted Auth/SMTP E2E verification, credential-gated Resend verification, invitation resend/reject UX, organization/workspace settings UI, and broader E2E/security testing.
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

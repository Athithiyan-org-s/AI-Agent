# Development Progress
Updated 2026-11-28.

See [Prompt Stage Checklist](PROMPT-STAGE-CHECKLIST.md) for the full 00–21 tracker.

| Phase | Status | Verification |
|---|---|---|
| 00 | Complete | Repository/product audit reports |
| 01 | Complete | Owner-approved ADRs dated 2026-11-28 |
| 02 | Complete (foundation) | Application CI passed |
| 03 | **Complete** | Hosted project ACTIVE_HEALTHY/Postgres 17.12; Phase 03 migrations 001,002,003,005,006,007,008 applied; six public tables RLS enabled+forced; policies/grants/indexes/constraints/Storage/audit verified; remote synthetic tenant tests passed and rolled back; hosted types generated. See [Phase 03 report](PHASE03_HOSTED_IMPLEMENTATION.md). |
| 04 | In Progress | Hosted migrations 004 and 009–014 applied. Migration 014 adds invoker-facing public RPCs, private privileged implementations, durable invitation expiry, and a database-enforced 60-second resend cooldown. Hosted security advisor: zero findings; health advisor: zero findings; three informational unused-index notices remain. Remote synthetic expired/valid invitation acceptance and audit checks passed and rolled back. Application CI and Database CI passed on branch-head snapshot f24526d (run 46135912666: format, lint, typecheck, unit tests, production build; run 46135912662: disposable Supabase startup, migration replay, database lint, pgTAP security tests, generated types and typecheck). Documentation-only commits after f24526d have separate CI runs that must pass for the current PR head before merge. Hosted Auth SMTP, Resend delivery, and live browser acceptance remain unverified. The repository has no app deployment workflow. Auth callback, signup, verification resend, password recovery, invitation API, invitation recipient continuation, production email fail-closed behavior, and protected-layout verification have unit coverage. Real hosted Auth/SMTP and external Resend delivery remain unverified. |
 
Phase 03/04 used authorized remote Supabase and GitHub integrations. No local CLI or Docker was required on the owner's computer. No hosted database reset or destructive data operation was performed.

**Phase 05 remains not started until Phase 04 acceptance.**

# Supabase Setup

## Hosted project

Authorized remote target verified 2026-11-28:

- Project: AI Agent Project
- Ref: `imcxwffahbtprubnpzur`
- Region: Seoul (`ap-northeast-2`)
- Status: ACTIVE_HEALTHY
- PostgreSQL 17.12

Phase 03 core migrations were applied directly through the authorized Supabase integration. No project was created, no reset was performed, and no secrets were exposed.

See [Phase 03 hosted implementation](PHASE03_HOSTED_IMPLEMENTATION.md) for migration records, schema verification and limitations.

## Remote-only operations

Users without local development tools do not need to run Supabase CLI or Docker for remote implementation. Migrations are committed to GitHub and applied via the authorized integration. CI validates migrations against a disposable local Supabase environment.

## Optional local development

Local CLI/Docker setup is only for contributors who want a local stack. It is not required for hosted migration work.

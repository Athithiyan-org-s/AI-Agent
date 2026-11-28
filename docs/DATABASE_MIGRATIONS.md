# Database migrations

Migration SQL under `supabase/migrations` is the source of truth.

## Hosted deployment record
The hosted project was inspected before DDL: no public application tables and no migration history. Applied:
- `20261128000100_workspace_security_foundation.sql`
- `20261128000200_invitation_expiry_and_privilege_grants.sql`
- `20261128000300_storage_viewer_permissions.sql`
- `20261128000500_harden_rls_auto_enable_function.sql`
- `20261128000600_least_privilege_table_grants_and_org_policy.sql`
- `20261128000700_audit_events_foundation.sql`
- `20261128000800_preserve_audit_history_on_workspace_delete.sql`

Migration 004 remains unapplied to hosted project because it contains Phase 04 provisioning, organization RPC, avatar and audit event producers. See [remote report](PHASE03_HOSTED_IMPLEMENTATION.md).

## Remote workflow
Inspect health/history/schema; review SQL and privileges; commit migration; apply through authorized integration; verify catalog/history/advisors; generate hosted types and commit; run CI on disposable DB. Never use CI against hosted.

## Optional local contributor workflow
`pnpm db:start`, `pnpm db:reset`, `pnpm db:test`, `pnpm db:lint`, `pnpm db:types`. Never reset hosted DB.

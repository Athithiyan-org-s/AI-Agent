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
- `20261128000400_auth_workspace_provisioning_audit.sql` (applied during Phase 04; recorded after the original Phase 03 sequence)
- `20261128000900_invitation_resend_and_rejection.sql`
- `20261128001000_workspace_settings_rpc.sql`
- `20261128001100_organization_rpc_invoker_security.sql`
- `20261128001200_allow_secure_invitation_token_rotation.sql`
- `20261128001300_fix_invitation_rejection_and_org_rpc.sql`

All listed migrations are recorded in the hosted project. The Phase 04 migrations provide Auth signup provisioning, invitation lifecycle RPCs, and workspace settings. Hosted migration history uses generated version timestamps, so the migration 004 name appears later than 008 in the remote history.

## Remote workflow

Inspect health/history/schema; review SQL and privileges; commit migration; apply through authorized integration; verify catalog/history/advisors; generate hosted types and commit; run CI on disposable DB. Never use CI against hosted.

## Optional local contributor workflow

`pnpm db:start`, `pnpm db:reset`, `pnpm db:test`, `pnpm db:lint`, `pnpm db:types`. Never reset hosted DB.

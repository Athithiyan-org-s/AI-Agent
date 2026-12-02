# Phase 03 Hosted Supabase Implementation Report

Updated 2026-11-28.

## Target verification

- Project: AI Agent Project
- Project ref: `imcxwffahbtprubnpzur`
- Organization: `lrdlackdpavtsnhhdzvg`
- Region: `ap-northeast-2` (Seoul)
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: `17.12.0.000` (engine 17)
- Pre-change: no public application tables and no recorded migrations.

## Applied migrations

| Repository migration                                             | Hosted result | Purpose                                                                   |
| ---------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------- |
| `20261128000100_workspace_security_foundation.sql`               | Applied       | Core tables, RLS, helpers, private workspace bucket and policies          |
| `20261128000200_invitation_expiry_and_privilege_grants.sql`      | Applied       | Membership/invitation guards and Storage path checks                      |
| `20261128000300_storage_viewer_permissions.sql`                  | Applied       | Viewer upload restriction                                                 |
| `20261128000500_harden_rls_auto_enable_function.sql`             | Applied       | Revoke Data API execution on existing Supabase RLS event-trigger function |
| `20261128000600_least_privilege_table_grants_and_org_policy.sql` | Applied       | Least-privilege grants, FK indexes, corrected organization update scope   |
| `20261128000700_audit_events_foundation.sql`                     | Applied       | Shared audit table, indexes, forced RLS, owner/admin read policy          |
| `20261128000800_preserve_audit_history_on_workspace_delete.sql`  | Applied       | Audit FK uses SET NULL to retain history after workspace deletion         |

Migration `20261128000400_auth_workspace_provisioning_audit.sql` was **not applied**. It is Phase 04 provisioning (personal workspace trigger, organization RPC, avatar bucket and audit event producers). Its audit table/policy is idempotent and matches the separately deployed foundation.

## Hosted schema verified

Tables: `profiles`, `organizations`, `workspaces`, `workspace_members`, `invitations`, `audit_events`.

Catalog checks verified RLS enabled and forced on all six; policies, FKs, checks, uniqueness, indexes and grants.

## Privilege remediation

Migration 006 revokes all table privileges then grants only:

- profiles: SELECT, UPDATE
- organizations: SELECT, INSERT, UPDATE
- workspaces: SELECT, INSERT, UPDATE
- workspace_members: SELECT, UPDATE, DELETE
- invitations: SELECT, INSERT, UPDATE
- audit_events: SELECT (owner/admin RLS)

Checks confirm anon cannot read profiles; authenticated cannot insert profiles, delete invitations, or TRUNCATE. Organization update policy correlates `workspaces.organization_id = organizations.id`.

## Remote runtime tests (synthetic; transaction rollback)

- Owner reads own profile/workspace and all workspace members.
- Member reads their workspace but not a second tenant.
- Member sees only their own membership row.
- Member self-promotion to owner is blocked.
- Viewer Storage upload is denied.
- Workspace owner can read audit event; ordinary member cannot.
- Restricted grants verified.
- Audit event survives workspace deletion and tenant reference becomes NULL.
- Confirmed all synthetic user/org/workspace/storage fixtures were absent after rollback.

## Storage

Private `workspace-files` bucket: 25 MiB maximum, MIME allowlist. Policies scope workspace/user path, membership and role. No public bucket created.

## Extensions

No new extensions enabled. Existing `pgcrypto` is installed. pgvector is available but not installed; embeddings are a later phase.

## Advisors

- Security: WARN for authenticated EXECUTE on `public.accept_workspace_invitation(text)`. Intentional authenticated RPC validates identity/email, digest, expiry and accepts atomically. Review before production.
- Performance: no unindexed FK findings. INFO unused-index notices expected on an empty schema.
- Health: no findings.

## Types

Generated from actual hosted schema and committed to `packages/db/src/hosted-phase03.types.ts`. This is the Phase 03 hosted snapshot; application types remain separate because migration 004 is not hosted-applied.

## CI and limitations

GitHub Actions validates migrations on a disposable local Supabase stack and runs pgTAP, generated types and app typecheck; CI does not deploy to hosted. Hosted synthetic SQL tests and catalog checks were executed; full hosted pgTAP suite was not run.

## Status

**COMPLETE for Phase 03 foundation.** Hosted migrations, schema, RLS/grants, Storage, audit table, hosted types and remote synthetic tenant tests were verified. Phase 04 provisioning and hosted Auth/SMTP configuration remain out of scope.

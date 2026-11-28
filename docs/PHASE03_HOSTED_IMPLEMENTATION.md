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
| Repository migration | Hosted result | Purpose |
|---|---|---|
| `20261128000100_workspace_security_foundation.sql` | Applied | Core profile, org, workspace, membership, invitation tables; RLS; helper functions; workspace-files bucket and policies |
| `20261128000200_invitation_expiry_and_privilege_grants.sql` | Applied | Hardened membership/invitation triggers, expiry and Storage owner-path checks |
| `20261128000300_storage_viewer_permissions.sql` | Applied | Viewer upload restriction |
| `20261128000500_harden_rls_auto_enable_function.sql` | Applied | Revoke Data API EXECUTE on existing Supabase RLS event-trigger function |
| `20261128000600_least_privilege_table_grants_and_org_policy.sql` | Applied | Least-privilege grants, FK indexes, corrected org update tenant scope |
| `20261128000700_audit_events_foundation.sql` | Applied | Shared audit table, indexes, forced RLS and owner/admin read policy |

Migration `20261128000400_auth_workspace_provisioning_audit.sql` was **not applied**. It is Phase 04 provisioning (personal workspace trigger, organization RPC, avatar bucket and audit event producers). Its audit table/policy creation was made idempotent so it can run after the separately deployed audit foundation.

## Hosted schema verified
Tables: `profiles`, `organizations`, `workspaces`, `workspace_members`, `invitations`, `audit_events`.

Catalog checks verified RLS enabled and FORCE on all six tables; policies, FKs, checks, uniqueness, indexes and grants.

## Privilege remediation
Remote catalog checks exposed excessive authenticated grants. Migration 006 revoked all then re-granted:
- profiles: SELECT, UPDATE
- organizations: SELECT, INSERT, UPDATE
- workspaces: SELECT, INSERT, UPDATE
- workspace_members: SELECT, UPDATE, DELETE
- invitations: SELECT, INSERT, UPDATE
- audit_events: SELECT only (RLS restricts to workspace owners/admins)

Checks confirm anon cannot read profiles, authenticated cannot insert profiles, delete invitations, or TRUNCATE tables. The org-update policy now correlates `workspaces.organization_id = organizations.id`.

## Tenant runtime verification
Executed synthetic user/workspace security checks inside explicit transactions and rolled them back:
- Owner reads their profile/workspace and members.
- Member reads member workspace but not another tenant.
- Member sees only own membership row.
- Member self-promotion to owner does not succeed.
- Viewer storage upload is denied.
- Owner/admin can read a test audit event; ordinary member cannot.
- Anonymous profile SELECT, authenticated profile INSERT, invitation DELETE and TRUNCATE grants are false.
- Confirmed synthetic users/orgs/workspaces/storage test rows are absent after rollback.

These are remote SQL runtime checks, not a full hosted pgTAP run.

## Storage
Private `workspace-files` bucket: 25 MiB maximum, MIME allowlist. Policy catalog confirms membership/path scope, role-restricted upload and uploader/admin update/delete. No public bucket was created.

## Extensions
No new extensions were enabled. Existing installed baseline includes `pgcrypto`; pgvector is available but not installed, because knowledge/embedding features are later phases.

## Advisors
- Security: one WARN for authenticated EXECUTE on `public.accept_workspace_invitation(text)`. Intentional authenticated RPC: validates identity/email, digest, expiry and accepts atomically. Review before production.
- Performance: no unindexed FK findings after migration 006. INFO unused-index notices are expected on a newly created empty schema.
- Health: no findings.

## Types
Generated from the actual hosted schema and committed to `packages/db/src/hosted-phase03.types.ts`. It is a hosted Phase 03 snapshot; application migration-derived types remain separate because migration 004 is not hosted-applied.

## CI
GitHub Actions validates migrations on a disposable local Supabase stack and runs pgTAP, generated types and application typecheck. It does not deploy to hosted Supabase. Latest branch CI status is linked from PR #1.

## Status
**COMPLETE for Phase 03 foundation.** Hosted migrations, schema, RLS/grants, Storage, audit table, generated types and remote synthetic tenant runtime checks were verified. Phase 04 provisioning and hosted Auth/SMTP configuration remain out of scope.

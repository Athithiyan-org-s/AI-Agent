# Phase 03 Hosted Supabase Implementation Report

Updated 2026-11-28.

## Target verification

- Project: AI Agent Project
- Project ref: `imcxwffahbtprubnpzur`
- Organization: `lrdlackdpavtsnhhdzvg`
- Region: `ap-northeast-2` (Seoul)
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: `17.12.0.000` (engine 17)
- Before changes: no public application tables; no recorded migrations.

## Applied migrations

| Repository migration | Hosted result | Purpose |
|---|---|---|
| `20261128000100_workspace_security_foundation.sql` | Applied | Profiles, organizations, workspaces, memberships, invitations, private helpers, RLS, tenant Storage bucket/policies |
| `20261128000200_invitation_expiry_and_privilege_grants.sql` | Applied | Tightened membership/invitation guards, expiry and Storage owner-path checks |
| `20261128000300_storage_viewer_permissions.sql` | Applied | Restricts file uploads to non-viewer roles |
| `20261128000500_harden_rls_auto_enable_function.sql` | Applied | Revokes Data API execution on existing Supabase RLS event-trigger function |
| `20261128000600_least_privilege_table_grants_and_org_policy.sql` | Applied | Least-privilege table grants, two FK indexes, fixes organization-update tenant scope |

Migration `20261128000400_auth_workspace_provisioning_audit.sql` was **not applied**. It belongs to Phase 04 provisioning (personal workspace creation, organization RPC, avatar bucket and event triggers). Phase 03 deliberately does not deploy those Phase 04 changes.

## Hosted objects verified

Tables:
- `public.profiles`
- `public.organizations`
- `public.workspaces`
- `public.workspace_members`
- `public.invitations`

All five have RLS enabled **and forced**. Catalog inspection verified operation-specific policies, foreign keys, unique/check constraints, and indexes.

Private schema helpers use pinned empty `search_path`, qualified objects, and controlled EXECUTE grants. Public invitation acceptance is an authenticated-only SECURITY DEFINER RPC with identity, expiry and token-digest checks.

Storage bucket `workspace-files` exists, is private, has a 25 MiB cap and a MIME allowlist. Policy catalog confirms member-read, role-restricted upload, uploader/admin update/delete scope.

## Privilege remediation

Catalog inspection exposed excess table privileges for authenticated users inherited from the project's defaults. Migration 006 revokes all then grants only:
- profiles: SELECT, UPDATE
- organizations: SELECT, INSERT, UPDATE
- workspaces: SELECT, INSERT, UPDATE
- workspace_members: SELECT, UPDATE, DELETE
- invitations: SELECT, INSERT, UPDATE

Remote privilege checks confirmed INSERT/DELETE/TRUNCATE are denied on tables where not explicitly intended. The organization update policy was also corrected to correlate `workspaces.organization_id = organizations.id`.

## Advisor results

- Security: one WARN remains for authenticated execution of `public.accept_workspace_invitation(text)`. This is intentional API surface: the RPC validates auth identity, uses token hash lookup, expiry and invited-email match, and performs acceptance atomically. Review before production.
- Performance: INFO unused-index notices on an empty new schema; these are expected before workload. Foreign-key coverage notices were addressed with indexes on `organizations.created_by` and `invitations.invited_by`.
- Health: no findings.

## Types

Generated from the hosted schema and committed as `packages/db/src/hosted-phase03.types.ts`. It intentionally reflects only deployed Phase 03 tables/functions. The app's current broader migration-derived types remain separate because Phase 04 migration 004 is not deployed.

## Verification

- Remote project health and database version: verified.
- Remote migration application/history: verified.
- Table/constraint/index/policy/RLS/grant/bucket catalog checks: executed.
- Remote generated types: generated from actual hosted schema.
- GitHub Actions: local disposable database migration/pgTAP/typecheck checks are run by CI; no hosted DB is used by CI.
- Hosted tenant isolation with synthetic users: not yet executed; catalog/policy checks are not equivalent to an end-to-end tenant test.
- Hosted pgTAP suite: not run because the current full suite assumes Phase 04 migration 004's audit table and provisioning triggers.
- No reset, destructive DDL, or production data mutation was performed. The hosted schema is currently empty of application rows.

## Status

**PARTIALLY COMPLETE.** Hosted Phase 03 core schema is applied and catalog-verified. Full acceptance remains blocked on remote runtime tenant-isolation tests and audit infrastructure. Applying Phase 04 migration 004 is intentionally out of scope for this task.

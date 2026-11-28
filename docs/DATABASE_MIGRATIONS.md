# Database migrations

Migration SQL under `supabase/migrations` is the source of truth.

## Hosted deployment record
The connected project was inspected before applying DDL; it had no public app tables or recorded migrations. Applied:
- `20261128000100_workspace_security_foundation.sql`
- `20261128000200_invitation_expiry_and_privilege_grants.sql`
- `20261128000300_storage_viewer_permissions.sql`
- `20261128000500_harden_rls_auto_enable_function.sql`
- `20261128000600_least_privilege_table_grants_and_org_policy.sql`

Migration 004 is intentionally not hosted-applied because it contains Phase 04 auth provisioning and organization/avatar/audit triggers. See [remote report](PHASE03_HOSTED_IMPLEMENTATION.md).

## Remote workflow
1. Inspect project health and existing migration/schema state.
2. Review SQL, destructive operations, grants, RLS and dependencies.
3. Commit migration file to feature branch.
4. Apply through authorized Supabase integration to the explicitly approved project.
5. Verify migration history, schema, policies, grants, indexes and advisors.
6. Generate hosted schema types from the actual database and commit snapshot.
7. Run CI on a disposable DB; never point CI at production.

## Optional local workflow
Contributor-only commands: `pnpm db:start`, `pnpm db:reset`, `pnpm db:test`, `pnpm db:lint`, `pnpm db:types`. Do not use reset against hosted.

# Database security model

## Tenant boundaries
Six public tables (`profiles`, `organizations`, `workspaces`, `workspace_members`, `invitations`, `audit_events`) have RLS enabled and forced. Access is constrained by active membership, self-profile policies and role helpers.

## Grants
Hosted Phase 03 revokes all table privileges from authenticated/anon/PUBLIC and grants only:
- profiles: SELECT, UPDATE
- organizations: SELECT, INSERT, UPDATE
- workspaces: SELECT, INSERT, UPDATE
- workspace_members: SELECT, UPDATE, DELETE
- invitations: SELECT, INSERT, UPDATE
- audit_events: SELECT only, further limited to workspace owners/admins by RLS

## Roles and invitation security
Owner membership is trigger-created and protected. Admin/manager role grants are limited. Membership identity is immutable. Invitation acceptance uses a hashed token, authenticated email, expiry and atomic RPC.

## SECURITY DEFINER
Private helpers have empty search_path, qualified references and restricted grants. Supabase's existing `public.rls_auto_enable()` event trigger remains enabled but EXECUTE is revoked from anon/authenticated. Advisor WARN remains for authenticated EXECUTE on `public.accept_workspace_invitation(text)`; this is intentional RPC API surface with caller/email/digest/expiry checks and transactionally accepts. Review before production.

## Audit
`audit_events` is RLS-enabled/forced and authenticated SELECT is granted only with owner/admin workspace policy. Client roles cannot write/delete audit history. Workspace deletion sets the workspace reference NULL, preserving event history. Event producers are in Phase 04 migration 004 and are not hosted-applied.

## Storage
Private `workspace-files` bucket (25 MiB, MIME allowlist). Policies validate workspace/user path, membership and role; viewer upload is denied.

## Verification
Hosted catalog checks and transaction-scoped synthetic tenant tests confirmed owner/member isolation, self-role escalation denial, viewer storage-write denial, audit read scoping and retention, and restricted grants. Test fixtures were rolled back and confirmed absent. See [Phase 03 hosted report](PHASE03_HOSTED_IMPLEMENTATION.md).

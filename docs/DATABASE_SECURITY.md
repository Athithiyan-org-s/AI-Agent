# Database security model

## Tenant boundaries
All five current public tenant tables (`profiles`, `organizations`, `workspaces`, `workspace_members`, `invitations`) have RLS enabled and forced. Access is constrained by active membership, self-profile policies, and owner/admin/manager role helpers.

## Grants
Hosted Phase 03 migration 006 revokes all table privileges from authenticated/anon/PUBLIC and reapplies explicit authenticated privileges:
- profiles: SELECT, UPDATE
- organizations: SELECT, INSERT, UPDATE
- workspaces: SELECT, INSERT, UPDATE
- workspace_members: SELECT, UPDATE, DELETE
- invitations: SELECT, INSERT, UPDATE

Authenticated users cannot directly insert profile/membership rows or delete organizations/workspaces/invitations; RLS further restricts row access. Service-role/postgres privileges are privileged and must only be used server-side.

## Roles
Owner is provisioned by workspace trigger and protected. Admin can manage limited non-owner roles; manager invitations are restricted. Membership identity is immutable. Invitation acceptance uses a hashed token, current authenticated email, expiry, and atomic RPC.

## SECURITY DEFINER
Internal helper functions are in non-exposed `private`, pinned empty search_path, qualified references and controlled grants. Existing Supabase `public.rls_auto_enable()` event-trigger function has EXECUTE revoked from anon/authenticated while its event trigger remains enabled.

Advisor WARN remains for `public.accept_workspace_invitation(text)` being executable by authenticated. This is an intentional RPC: it verifies caller identity/email, invitation digest and expiry, and accepts transactionally. It should receive a focused security review before production.

## Storage
Private `workspace-files` bucket (25 MiB limit, MIME allowlist). Policies scope path workspace/user identity, membership and role; viewers cannot upload.

## Verification and limitations
Remote catalog checks confirmed RLS enabled+forced, policy definitions, grants, bucket settings and helper function privileges. Hosted synthetic tenant-isolation tests are still pending. See Phase 03 hosted report. Never expose service-role credentials or raw invitation tokens.

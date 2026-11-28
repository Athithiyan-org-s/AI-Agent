# Database security model

## Tenant boundaries
Every exposed tenant table has RLS enabled and forced. Authenticated table grants are explicit; anon and PUBLIC receive no table privileges. Tenant access uses active workspace membership. Organization access is derived from its organization workspace.

## Roles
Workspace roles are owner, admin, manager, member, viewer. Owner is assigned by the workspace-creation trigger and cannot be demoted or removed by user-facing SQL. Admin can grant manager/member/viewer but not admin/owner. Manager may invite member/viewer only. Membership insert is not exposed; invitation acceptance is performed by a server-safe RPC that checks hashed token, expiry and the authenticated email claim.

## Invitation token handling
The database stores only a SHA-256 hex digest. Raw tokens should be generated with cryptographically secure randomness and returned only by the server at creation. The current SQL insert contract expects the hash. Token acceptance must be invoked server-side or from an authenticated session, and tokens must be redacted from logs.

## SECURITY DEFINER
Internal helper functions are in non-exposed `private` schema, have empty search_path, fully qualified references, and limited EXECUTE grants. They bypass membership-table RLS only to prevent recursive policy checks. The public acceptance RPC is restricted to authenticated role and validates the user's JWT email.

## Limitations / follow-up
- No ownership transfer procedure exists yet; workspace owner row is protected.
- Invitation email delivery, token generation, rate limiting, and UI are future server/application work.
- JWT email is used for invitation acceptance; email confirmation policy and auth provider configuration must be finalized before production.
- Organization/workspace deletion is not user-exposed.
- Service-role operations still bypass RLS and must be authorization-checked in application services.
- RLS tests are mandatory before claiming security verification.

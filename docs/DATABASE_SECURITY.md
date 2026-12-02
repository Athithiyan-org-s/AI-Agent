# Database security model

## Tenant boundaries

Six public application tables (profiles, organizations, workspaces, workspace_members, invitations, audit_events) have RLS enabled and forced. Access is constrained by active workspace membership, self-profile policies, and role helpers.

## Grants

Hosted schema grants follow least privilege. Authenticated table access is limited to the privileges required by profile, organization, workspace, membership, invitation, and audit operations. Anonymous access to private application records is denied. Audit history is read-only to authenticated workspace owners/admins through RLS.

## Roles and invitation security

Owner membership is provisioned by database triggers and protected. Admin/manager role grants are limited. Membership identity is immutable. Invitation tokens are generated with cryptographic randomness and only their SHA-256 digests are persisted. Acceptance and rejection verify the authenticated account email and lock the invitation row.

## Privileged RPC architecture

The public API wrappers for the four invitation and organization RPCs are SECURITY INVOKER. Their elevated implementations reside in the non-exposed private schema as narrowly scoped SECURITY DEFINER functions. Internal functions set an empty search_path, use schema-qualified objects, and validate auth.uid() and operation-specific authorization. Execute is granted to authenticated callers only where invoked by the wrappers; anonymous and PUBLIC execution is revoked. The repository Data API configuration exposes only the public schema.

The latest hosted Supabase security advisor returned **zero findings** after migration 014. This does not replace function-level review or production security testing.

## Invitation expiration and resend

Migration 014 changes expired acceptance/rejection handling to persist status expired and return NULL instead of raising after the update. The API maps the NULL result to HTTP 410. Resend uses a database-enforced 60-second cooldown via last_resent_at, rotates the token digest, and validates role permissions and expiry.

## Audit

audit_events is RLS-enabled/forced and authenticated SELECT is granted only with an owner/admin workspace policy. Client roles cannot write/delete audit history. Workspace deletion sets the workspace reference NULL, preserving event history. Membership, invitation, profile, workspace, and organization operations produce audit records without storing passwords, raw invitation tokens, or credentials.

## Storage

Private workspace-files bucket (25 MiB maximum, MIME allowlist) and private profile-avatars bucket (2 MiB maximum, PNG/JPEG/WebP allowlist). Policies validate workspace/user path, membership and role; viewer upload is denied.

## Advisor status

- Security: no current advisor findings.
- Health: no current advisor findings.
- Performance: four informational unused-index notices remain on this low-data environment. Indexes have not been removed without workload evidence.

## Verification

Hosted catalog checks confirm RLS on all six application tables, restricted grants, private Storage buckets, and the RPC security modes above. Transaction-scoped synthetic tests confirmed durable invitation expiry, valid invitation acceptance, audit event creation, and cleanup by rollback. See docs/PHASE03_HOSTED_IMPLEMENTATION.md and the Phase 04 progress entry.

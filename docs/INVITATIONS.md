# Invitations

Invitation tokens are generated using cryptographically secure randomness. Only SHA-256 token digests are persisted. Acceptance/rejection operations validate the authenticated account email and invitation token, lock the invitation row, and enforce one-time state transitions.

## Supported

- Invite creation with role selection and a seven-day expiry.
- Resend invitation with token digest rotation and a new expiry.
- Pending invitations listing.
- Revoke pending invitations.
- Accept invitations.
- Reject invitations.
- Expiry persistence.
- Audit creation, resend, acceptance, revocation, rejection, and expiry.
- Sign-in continuation that preserves the invitation token for recipients who are not yet authenticated.

## Expiry behavior

Migration 014 changed acceptance/rejection handling for expired invitations. After validating the authenticated email, an expired invitation is updated to expired and the RPC returns NULL without raising an exception. This allows the status update and audit trigger to commit. The application maps the NULL result to HTTP 410. Expired invitations cannot be accepted or rejected.

## Resend safety

The resend RPC:

- Requires an authenticated user with permission to invite the requested role.
- Locks the pending invitation row.
- Enforces the existing 30-day maximum expiry horizon.
- Rotates the 64-character SHA-256 token digest.
- Records last_resent_at.
- Enforces a 60-second cooldown in the database, not only in the UI.

The old invitation token is invalid after a successful rotation.

## Email delivery

Email delivery uses a provider interface. Resend is used when server-only RESEND_API_KEY and INVITATION_FROM_EMAIL are configured.

Production invitation creation checks the provider configuration before creating a pending invitation. If delivery is unconfigured, the API fails closed and does not create an unusable pending invitation. If a provider call fails after insertion/rotation, the API attempts to revoke the pending invitation and confirms whether cleanup succeeded. Development can return a preview link, but no raw token is returned in production responses or logs.

**Real external delivery has not been verified in this environment.** Provider behavior has unit coverage using mocked HTTP responses. Configure credentials in the deployment secret manager and verify delivery through a controlled test inbox before enabling invitations for real users.

## Security

RLS and internal RPC authorization enforce role limits. Public RPCs are SECURITY INVOKER wrappers; privileged implementations reside in the private schema with restricted grants and an empty search path. Invite acceptance/rejection requires the authenticated email to match the normalized invitation email. Raw tokens never appear in database columns or audit metadata.

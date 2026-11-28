# Invitations

Invitation tokens are generated using cryptographically secure randomness. Only SHA-256 token digests are persisted. Acceptance/rejection RPCs validate token, expiry and signed-in email identity and lock the invitation row for atomic state transition.

## Supported
- Invite email, role selection and seven-day expiry.
- Resend invitation (rotates token digest and expiry through an authorized RPC; DB trigger allows pending-to-pending rotation only under the secure RPC).
- Pending invitations listing.
- Revoke pending invitations.
- Accept invitations.
- Reject invitations.
- Audit creation, resend, acceptance, revocation and rejection.

Email delivery uses a provider interface. Resend is used when `RESEND_API_KEY` and `INVITATION_FROM_EMAIL` are configured. If no provider is configured, production fails closed and does not reveal a raw token. Development may show a preview link. Email delivery has not been externally verified.

RLS and RPC authorization enforce role limits. Invite acceptance/rejection requires the authenticated email to match the normalized invitation email. Raw tokens never appear in ordinary database columns or audit metadata.
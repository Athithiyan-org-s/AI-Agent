# Invitations
Token is generated using cryptographically secure randomness; only SHA-256 digest is persisted. Acceptance uses the database RPC, locking and validating pending status, expiry and authenticated email before atomic membership insertion/status update. RLS limits invitation role grants.

Delivery is through a provider interface. Resend is supported when RESEND_API_KEY and INVITATION_FROM_EMAIL are configured; API success is reported as sent. Without credentials, status is not_configured. Development returns a preview link; production never returns raw token. Pending invites can be listed and revoked. Re-send UX and reject flow are not yet implemented.

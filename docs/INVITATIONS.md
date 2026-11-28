# Invitations
Token is generated using cryptographically secure randomness; only SHA-256 digest is persisted. Acceptance uses the database RPC, locking and validating pending status, expiry and authenticated email before atomic membership insertion/status update. RLS limits invitation role grants.

Email delivery is not configured. Development API returns a preview link; production never returns the token. Delivery field is not_configured, not a claim of email sent. Pending invites can be listed; resend/revoke UX is not implemented.
# NEXORA AI Security Baseline

**Status:** Required design controls; implementation and verification pending.

## Security objectives
Protect identity, workspace data, provider credentials, documents, integrations, AI tools and execution infrastructure. Prevent cross-tenant access and limit the impact of compromised accounts or tools.

## Trust boundaries
- Browser: untrusted client; never a privileged authorization authority.
- Next.js server: presentation/server boundary; only explicitly required server secrets.
- FastAPI: trusted application boundary after token verification and authorization.
- Provider adapters: outbound boundary for approved prompt/context data.
- Workers and tools: privileged execution boundary; isolated and permission-scoped.
- Supabase: data and identity services protected by RLS, grants and server-side credentials.
- External integrations: untrusted systems; scope tokens and validate responses.

## Authentication and authorization
- Use Supabase Auth for identity and session lifecycle.
- Verify JWT signature, issuer, audience and expiry according to supported configuration.
- Do not trust user-editable metadata for role or permission decisions.
- Check workspace membership and role for every tenant-owned operation.
- Define resource-level access for documents, agents and workflows.
- Revoke sessions or credentials on relevant security events.

## Database controls
- Enable RLS on every exposed application table.
- Use membership-based policies, not merely authenticated-role checks.
- UPDATE policies require USING and WITH CHECK.
- Ensure SELECT policy permits legitimate updates.
- Keep internal tables in non-exposed schemas where appropriate.
- Avoid SECURITY DEFINER functions unless reviewed and necessary.
- Use parameterized queries and least-privilege database access.
- Test cross-tenant reads, writes, deletes and storage access.

## Secrets and provider credentials
- Never commit .env files, API tokens, passwords or private keys.
- Never expose Supabase secret/service-role keys or provider keys to browser code.
- Store provider credentials in a dedicated secret-management design, encrypted at rest with controlled decryption.
- Restrict secret access to required server-side services.
- Support revocation and rotation.
- Redact secrets from logs, traces and error responses.
- Do not request secrets in issue reports or chat transcripts.

## File and document security
- Use private storage buckets by default.
- Validate file type, size and content.
- Generate short-lived signed URLs only after authorization.
- Safely parse untrusted uploads.
- Treat document text as untrusted prompt input.
- Prevent path traversal and unsafe archive extraction.
- Enforce workspace ownership for metadata, chunks and embeddings.
- Apply retention and deletion policies.

## AI and agent security
- Treat prompts, retrieved documents, tool output and external content as untrusted.
- Separate instructions from retrieved content.
- Use explicit tool allowlists and scoped permissions.
- Require human approval for destructive, financial, external communication or other sensitive actions.
- Restrict tool execution by time, CPU, memory, network and output size.
- Prevent arbitrary host filesystem and internal network access.
- Apply SSRF defenses to URL fetchers.
- Validate tool arguments and outputs.
- Record execution and approval events.
- Apply per-user/workspace quotas and spending limits.

## API and infrastructure
- Validate all input with typed schemas.
- Configure strict CORS origins and rate limits.
- Use secure transport in deployed environments.
- Limit request sizes.
- Use request IDs and structured audit events.
- Separate development, staging and production credentials.
- Pin dependencies and review security advisories.
- Build minimal containers with non-root users where practical.
- Back up data and periodically test restoration.

## Logging and incident response
Never log raw secrets, access tokens or unnecessary document/message contents. Record actor, workspace, action, resource, outcome and timestamp for security-relevant events. Define procedures for credential revocation, session invalidation, incident triage, evidence preservation and user notification.

## Required security tests
- User A cannot read or mutate User B's workspace data.
- Workspace members cannot perform owner/admin-only actions.
- Invalid, expired or wrong-audience tokens are rejected.
- Client-supplied workspace IDs cannot bypass membership checks.
- Storage objects cannot be accessed without authorization.
- Provider credentials never appear in frontend bundles or API responses.
- Prompt injection cannot expand tool permissions.
- Workers cannot access host secrets or unrelated tenant resources.
- Rate limits and execution budgets are enforced.

## Release gate
Security implementation is not complete until policies, tests, secret handling, storage controls, worker isolation and operational procedures have been implemented and independently reviewed. This document is a baseline, not a compliance certification.

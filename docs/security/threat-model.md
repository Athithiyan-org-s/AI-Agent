# Security Threat Model

## Assets

User identities/sessions, tenant data, provider credentials, prompts/files/embeddings, agent/tool privileges, workflow definitions, local endpoints, billing/usage and audit history.

## Trust boundaries

Browser to application API; API to Supabase/providers; runtime to tools; workers to files/parsers; retrieval to document content; workflow runtime to external services; extensions to infrastructure; cloud to local gateway.

## Threats and controls

### Broken tenant isolation

RLS on current public tables, active membership helpers, tenant-immutable fields, private Storage path policy, and cross-tenant pgTAP cases. Future joins/RPC/views/realtime/vector paths require review and tests.

### Secret leakage

Server-only keys, private vault references, structured redaction, secret scanning and no secrets in client bundle or logs.

### Prompt injection/untrusted content

Treat documents, web pages, model output and tool results as data; explicit allowlists, permission checks external to model and approval gates.

### Unsafe tools/autonomy

Least privilege, risk classification, approvals, previews, budgets, limits, cancellation and audit.

### SSRF/upload parser attacks

URL/IP validation, redirects revalidation, egress controls, upload size/type allowlists, content sniffing, isolated parsers and timeouts.

### Cost/DoS

Budgets, concurrency, token/step caps, timeouts, rate limits, circuit breakers and cancellation.

### OAuth/webhooks

PKCE/state, minimal scopes, encrypted tokens, signature/replay checks and rotation.

## Phase 03 implementation

Profiles, organizations, workspaces, workspace memberships and invitations are RLS-enabled and forced. Anon/PUBLIC table grants are revoked; authenticated grants are explicit. Internal membership helpers are in non-exposed private schema, SECURITY DEFINER with empty search_path and restricted execute. Invitation tokens are stored as SHA-256 digests; acceptance checks token, expiry and database email. Workspace-files bucket is private and path-scoped.

**Verification status:** security policies are implemented but not verified until database CI/pgTAP succeeds. This is not a completed production audit.

## Minimum security gates

RLS/storage negative tests, secret scanning, dependency review, auth/API tests, SSRF/upload tests, agent approvals, budget/loop tests, audit coverage and backup restore rehearsal before production.

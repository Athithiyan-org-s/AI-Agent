# Security Threat Model

## Assets

- User identities and sessions
- Workspace and organization data
- Provider API keys and OAuth tokens
- Private prompts, conversations, files, and embeddings
- Agent and workflow definitions
- Tool execution privileges
- Local machine access and local AI endpoints
- Billing and usage records
- Audit history

## Trust boundaries

1. Browser/mobile/desktop client to application API
2. Application API to Supabase
3. Application API to AI providers
4. Agent runtime to tool handlers
5. Worker to uploaded files and parsers
6. Retrieval service to document content
7. Workflow runtime to external services
8. Marketplace packages to application infrastructure
9. Cloud services to user-configured local gateway

## Principal threats and controls

### Broken tenant isolation
Threat: a user reads or modifies another workspace's records through direct APIs, joins, RPCs, storage paths, realtime, or vector search.
Controls: server authorization, RLS on all exposed tables, workspace membership validation, storage policies, scoped retrieval before vector search, cross-tenant automated tests.

### Secret leakage
Threat: API keys or OAuth tokens appear in client bundles, logs, errors, source control, telemetry, or database reads.
Controls: server-only secrets, encrypted vault references, redaction, environment validation, secret scanning, no privileged client keys.

### Prompt injection and untrusted content
Threat: a document, web page, model output, or tool result instructs an agent to reveal data or bypass restrictions.
Controls: treat content as data, isolate system policy from retrieved content, explicit tool allowlists, structured arguments, permission checks outside the model, approval gates, scoped context.

### Tool abuse and unsafe autonomy
Threat: an agent sends messages, deletes data, publishes, buys, or executes commands without authorization.
Controls: least privilege, risk classification, server-side approval checks, previews, idempotency, budgets, step/time limits, kill switch, complete audit events.

### SSRF and unsafe URLs
Threat: URL ingestion or browser tools access metadata endpoints, localhost, internal networks, or sensitive resources.
Controls: URL parsing, DNS/IP validation, private/reserved range blocking, redirect revalidation, egress proxy, timeouts, size limits, content-type checks.

### Malicious uploads and parser exploits
Threat: oversized, malformed, polyglot, or exploit files compromise workers or leak data.
Controls: size/type allowlists, content sniffing, isolated parsers, timeouts, malware scanning where available, non-executable storage, least-privilege worker identity.

### Code and computer-use execution
Threat: generated code or browser automation damages files, secrets, or accounts.
Controls: isolated ephemeral execution, restricted filesystem/network, resource quotas, no ambient secrets, explicit user approval, allowlisted actions, complete audit.

### Cost exhaustion and denial of service
Threat: loops, retries, large context, parallel agents, or malicious callers create excessive provider charges.
Controls: per-user/workspace budgets, concurrency limits, token caps, step caps, timeouts, rate limits, circuit breakers, alert thresholds, cancellation.

### OAuth and webhook compromise
Threat: CSRF, token theft, overbroad scopes, spoofed webhook, or unsafe redirect.
Controls: state/PKCE, redirect allowlist, minimal scopes, encrypted tokens, signature verification, replay protection, rotation/revocation.

## Minimum security gates

- Authenticated API tests
- RLS and storage policy tests
- Cross-tenant negative tests
- Secret scanning in CI
- Dependency vulnerability review
- Input validation and output encoding
- SSRF tests
- Upload/parser isolation tests
- Agent permission/approval tests
- Workflow loop and budget tests
- Audit log coverage
- Backup and restore rehearsal before production

This document is an initial threat model, not a completed audit. Update it as the system evolves.

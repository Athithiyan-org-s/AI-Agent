# Security Review and Gates

This is a design review, not a penetration test. The existing threat model is useful but needs implementation-level controls and verification.

## High-risk decisions to settle before implementation

1. Credential storage/encryption, key management, rotation, and least-privilege access.
2. RLS design, helper functions, service-role usage and tenant-bound worker context.
3. Tool policy format and server enforcement; approvals bind immutable action details.
4. Agent autonomy limits: budget, tokens, steps, time, concurrency, recursion, cancellation and kill switch.
5. SSRF model for URLs, browser tools, local gateways and arbitrary endpoints.
6. Code/computer-use isolation: ephemeral sandbox, filesystem/network restrictions, secrets exclusion and resource quotas.
7. Upload parsing: allowlist, MIME sniffing, size limits, parser isolation, timeouts and malware scanning strategy.
8. Prompt-injection defenses: untrusted context separation, no policy override, tool-call validation, provenance.
9. Marketplace extension execution model: signed artifacts, review, permission disclosure, sandbox and update rollback.
10. Cost abuse: rate limits, atomic budget reservations, parallel limits, retry caps and circuit breakers.
11. OAuth/webhook security: state/PKCE, scope minimization, token vault, signature validation, replay protection.
12. Retention/deletion: chat, documents, embeddings, logs, backups and export behavior.

## Required control checklist

- [ ] Authentication/session protection and CSRF defenses as applicable.
- [ ] Authorization on every API operation; RLS tests for cross-tenant access.
- [ ] Secrets are server-only, encrypted/vaulted, redacted, scanned and rotated.
- [ ] API schema validation, output encoding and request size limits.
- [ ] Rate limit by user/workspace/provider/operation.
- [ ] SSRF protections: resolve/validate addresses, block private/reserved ranges, revalidate redirects, egress control.
- [ ] Uploads isolated from application process; no executable storage.
- [ ] Tool calls have typed schema, policy checks, timeouts and audit.
- [ ] Approvals cannot be replayed or reused after parameter changes.
- [ ] Durable workers use scoped credentials and idempotency.
- [ ] Retrieval is tenant-filtered before vector search.
- [ ] Logs avoid secrets, sensitive prompts and document content by default.
- [ ] CI secret/dependency scanning and security tests.
- [ ] Backup/restore, incident response and revocation tested before production.

## Risk register (initial)

| Risk                                      | Likelihood | Impact   | Priority | Mitigation                                              |
| ----------------------------------------- | ---------- | -------- | -------- | ------------------------------------------------------- |
| Cross-tenant data exposure                | Medium     | Critical | P0       | RLS + authorization + negative tests                    |
| Provider/OAuth secret leakage             | Medium     | Critical | P0       | Vault, server-only, redaction, rotation                 |
| Unbounded agent/tool actions              | High       | Critical | P0       | Policy engine, budgets, approval gates, kill switch     |
| Prompt injection causing tool misuse      | High       | High     | P0       | Untrusted-data boundary + independent permission checks |
| SSRF via custom endpoints/local AI        | Medium     | High     | P0       | DNS/IP validation, egress restrictions                  |
| Malicious file parser input               | Medium     | High     | P1       | Isolated workers, limits, scanning                      |
| Cost runaway/abuse                        | High       | High     | P0       | Atomic budget, quotas, rate limits                      |
| Worker duplication/replay                 | Medium     | High     | P1       | Idempotency, leases, deduplication                      |
| Marketplace supply-chain compromise       | Medium     | Critical | P2       | Signed/reviewed metadata, sandbox                       |
| Billing/webhook fraud or duplicate charge | Medium     | High     | P2       | Signature, idempotency, reconciliation                  |
| Local machine access abuse                | Medium     | Critical | P2       | Sandbox, explicit permissions, OS controls              |

Treat critical risks as release blockers unless an explicit, documented risk acceptance includes owner, mitigation and expiry.

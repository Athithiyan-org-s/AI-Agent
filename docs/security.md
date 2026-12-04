# Security and Governance

Protect prompts, documents, credentials, identities, organization data, agent actions, tool outputs, and execution infrastructure.

## Baseline

- Supabase Auth, server-side authorization, RLS and tenant isolation.
- Least-privilege roles and tool allowlists.
- Secrets server-side; never commit secrets or expose service-role keys.
- Input/output validation, rate limits and abuse controls.
- File size/type validation and safe parsing.
- SSRF protections for URL fetchers and webhooks.
- Prompt-injection defenses for retrieved content and tool output.
- Sandboxed code/terminal execution.
- Agent step/time/token/cost budgets, loop detection, cancellation.
- Logs and audit events with sensitive-data redaction.
- Approval gates for external, destructive, sensitive and financial actions.
- OAuth scope minimization and secure token handling.
- Dependency scanning and secure deployment.

## Risk classes

Low: read-only/reversible. Medium: limited change. High: external side effect, sensitive data, destructive, or financial. Critical: irreversible/high impact. High/Critical require explicit approval unless a narrow, auditable policy is approved. Approval must preview the action and parameters.

Agent instructions cannot override platform permission policies. Tool outputs are untrusted. Do not claim production-ready until auth, RLS, secrets, files, sandboxing, SSRF, prompt injection, budgets, audits, backups, monitoring and recovery are reviewed.


# Database Review

The current `docs/architecture/data-model.md` is a logical model only; it is not migration-ready and does not prove that schemas, constraints, indexes or policies exist.

## Missing or underspecified entities

- Workspace ownership/membership: role enum, membership status transitions, invitation acceptance, unique membership constraints, organization/workspace lifecycle.
- Provider secrets: credential vault metadata, encryption key version, rotation status, last-access audit; never plaintext.
- Model catalog: source/discovery timestamp, provider model ID uniqueness, capability schema/version, availability state, deprecation, pricing provenance/effective dates.
- Chat: message ordering/sequence, idempotency, stream state, attachments lifecycle, soft-delete/retention, branch constraints, provider request IDs.
- Usage: raw event idempotency, source/reconciliation state, estimated-vs-reported cost, currency precision, provider pricing version.
- Agents: execution lease, heartbeat, retry count, cancellation request, worker ID, idempotency key, terminal reason, trace correlation.
- Tools: handler deployment/version, permission grants, authentication references, schema version, execution idempotency.
- Approvals: action hash/immutable parameter snapshot, requester/approver authorization, expiry, decision reason, replay protection.
- Knowledge: ingestion attempts, parser version, checksum, failure category, chunk version, embedding model/version, retention/delete state, citation mapping.
- Workflows: schedule/trigger state, run idempotency, retries, pause/resume, worker lease and graph validation.
- Integrations: OAuth state/PKCE, scope grants, token reference, revocation, webhook secret reference, delivery/replay records.
- Billing/analytics: ledger-style usage, reconciliation, entitlement snapshots, webhook idempotency and budget reservations.

## Indexes/constraints to design

- Unique provider key; unique provider connection per workspace/provider (subject to multi-account requirement).
- Unique model provider/model identifier; index provider, availability, modality and updated/discovered time.
- Workspace + created_at indexes for conversations, agents, executions, collections, workflows and usage.
- Message conversation + sequence; unique idempotency key per scoped operation.
- Execution status + created/updated, lease expiry, worker ID; step sequence uniqueness.
- Approval status + expiry and execution/action hash.
- Document source/status; chunk document + index; vector index configured for chosen embedding dimensions.
- Unique workflow version number; node run identity; trigger due-time index.
- Membership workspace/user uniqueness; role/status indexes.
- Foreign keys with explicit cascade/restrict behavior; check constraints for nonnegative usage/cost, bounded states, budget units.
- Numeric/decimal cost types, not floating point; timestamps in UTC; currency codes.

## Tenant and RLS requirements

- Every tenant-owned row must have a direct workspace_id or a provable parent path; direct workspace_id is preferred for policy simplicity.
- Define helper functions for membership/role checks with careful SECURITY DEFINER search_path and execute grants.
- Policies separately for SELECT/INSERT/UPDATE/DELETE; no blanket allow.
- Validate that user can access both parent and child in inserts/updates; prevent moving records across tenants.
- Service-role worker actions must be scoped to a job/workspace, not unrestricted by convention alone.
- Storage object path includes tenant/workspace and owner scope; policy validates membership.
- Vector search functions enforce workspace filters before ranking; RPCs/views must not bypass RLS.
- Realtime publication only includes tables with suitable policies and payload minimization.
- Test anon, user A, user B, workspace admin, service role and revoked member cases.

## Audit and execution state

Audit events should be append-only, actor/system identity explicit, event category and target stable, redacted metadata, trace ID and timestamp. Execution records should retain transitions, attempts and terminal reasons. Consider an outbox table to atomically persist events before dispatch.

## Prioritized DB plan

**P0 before first tenant feature:** migrations setup, auth/profile/workspace membership, explicit constraints, indexes, RLS baseline and policy tests.
**P1 MVP:** provider connections (credential references), models, conversations/messages, attachments metadata, usage events, model comparison jobs, agent versions/executions/steps, tool permissions, approvals, audit.
**P2:** knowledge/document/chunks/vector, workflows, integrations, schedules, orgs.
**P3:** billing, marketplace, media assets, multi-agent task graph, analytics aggregates.

No migration is created or applied in Phase 00.

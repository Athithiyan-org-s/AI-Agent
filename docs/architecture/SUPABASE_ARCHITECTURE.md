# Supabase Architecture and Security
Status: Proposed; owner approval pending. Date: 2026-11-28.

## Components and responsibilities
- PostgreSQL: canonical product state, memberships, provider/model metadata, chats, agent runs/steps, usage, approvals and audit.
- Auth: identity/session/JWT; app tables map users to workspaces and roles.
- Storage: private buckets for attachments/artifacts; path includes workspace/owner scope; policies validate access.
- Realtime: notify clients of persisted chat/run/approval changes; not a queue or canonical source.
- Edge Functions: short webhooks, low-latency integration glue and small stateless tasks. Long-running agent/media/ingestion work goes to durable workers.
- pgvector: later knowledge retrieval; embeddings and search remain tenant-scoped.

## Access paths
1. Browser direct Supabase access is limited to explicitly safe, RLS-protected CRUD/subscriptions.
2. Sensitive operations—provider calls, credential management, approval decisions, agent dispatch, budget reservation and privileged writes—go through application server services.
3. User-scoped server requests should use the user's JWT and RLS where practical.
4. Workers use separate server-only credentials and scoped execution context. Privileged access is minimized and never authorized only by a caller-supplied workspace ID.
5. Secret/service-role keys never enter client bundles, browser storage, logs or task payloads.

## RLS baseline
- Every exposed tenant table enables RLS and grants only required roles.
- Separate SELECT/INSERT/UPDATE/DELETE policies; explicit role target; check both old and resulting row on updates.
- Every tenant row includes workspace_id where practical. Validate parent/child scope and prevent tenant reassignment.
- Membership/role helper functions must be carefully audited; SECURITY DEFINER uses pinned search_path and restricted grants.
- Index policy filter columns and membership lookup keys.
- Storage policies validate workspace membership and object scope.
- Realtime publication only includes policy-protected tables and minimal payload.
- Vector search filters tenant scope before similarity ranking; RPC/view paths cannot bypass RLS.
- Test anon, user A, user B, member/admin, revoked member and scoped worker cases, including negative cross-tenant tests.

## Migration and testing
SQL migrations are the schema source of truth. CI runs migrations against local/disposable Supabase and pgTAP policy tests. Generated TS database types are checked into/produced by a reproducible command. Dev seeds use synthetic data only. Destructive migrations require explicit review and backup/rollback plan.

## Provider credential vault
**Proposed implementation:** application-level envelope encryption. Store ciphertext and metadata in a non-exposed/private schema/table; application receives only a credential reference. Encrypt provider secret with AES-256-GCM data key; wrap data key with a managed KMS key (KEK) in production. Local development may use a randomly generated key injected from a local secret file/environment. Record key version, nonce, ciphertext, provider, workspace, created/rotated/revoked timestamps and last-access audit. Never store plaintext or return secret after save.

The vault interface abstracts KMS so deployment can choose a managed KMS without coupling domain code. Rotation: version keys, re-wrap/re-encrypt in a controlled job, revoke provider key at source, audit. Credentials are retrieved only by a server/worker operation authorized for a specific connection and provider request.

Supabase Vault is suitable for database-side secrets, but it is not selected as the end-user BYOK credential store; user credentials must be isolated from client/API access and governed by application vault authorization.

## Storage lifecycle
Private by default. Enforce MIME/size allowlists, sniff actual type, malware scan where appropriate, isolated parsing, tenant path policy, signed URL TTL, retention/deletion and orphan cleanup. Do not execute uploaded files.

## Edge Function constraints
Use for short operations only. Hosted limits and runtime constraints can change; check official docs when implementation begins. Do not rely on Edge Functions for durable agent loops, CPU-heavy parsing or long media jobs.

## Approval gates
Before Phase 03, confirm deployment/KMS provider, data region, auth methods, storage retention and backup expectations. Implementation must include RLS tests and server-only secret checks.

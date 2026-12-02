# Supabase Architecture and Security

Status: Accepted; owner approval 2026-11-28.

## Components and responsibilities

- PostgreSQL: canonical product state, tenancy, future provider/model metadata, chats, agent runs, usage, approvals and audit.
- Auth: identity/session/JWT; app tables map users to workspaces and roles.
- Storage: private buckets for attachments/artifacts; path includes workspace/user scope; policies validate access.
- Realtime: notify clients only about persisted changes, with authorized subscriptions; not a queue or canonical source. The foundation does not publish tenant tables broadly. Add tables to publication only after their access and payload model is reviewed.
- Edge Functions: short webhooks and stateless glue. Long-running work belongs to durable workers.
- pgvector: later knowledge retrieval; embeddings/search tenant-scoped.

## Access paths

1. Browser direct Supabase access is limited to explicitly safe, RLS-protected CRUD/subscriptions.
2. Sensitive operations—provider calls, credential management, approval decisions, agent dispatch, budget reservation and privileged writes—go through application server services.
3. User-scoped server requests use the user's JWT and RLS where practical.
4. Workers use separate server-only credentials and scoped execution context. Privileged access is minimized and never authorized only by a caller-supplied workspace ID.
5. Secret/service-role keys never enter client bundles, browser storage, logs or task payloads.

## RLS baseline

- All current public tenant tables enable and FORCE RLS. Explicit table grants are restricted to authenticated users; anon and PUBLIC have no grants.
- Policies are separated by operation and use active workspace membership and explicit roles.
- Tenant ownership fields and membership identity cannot be reassigned.
- Storage policies validate workspace membership and path uploader identity.
- Internal helper functions are in non-exposed `private`, have pinned empty search_path, qualified objects, and restricted execute grants.
- Test anon, owner/admin/manager/member/viewer, revoked member, and cross-tenant paths in pgTAP.

## Migration and testing

SQL migrations are source of truth. CI runs migrations on local/disposable Supabase and pgTAP. Types are generated from the local database. Dev seeds are synthetic only. Destructive changes require review and rollback/backup plan.

## Provider credential vault

Application-level envelope encryption is the selected design direction. Store ciphertext and metadata in a non-exposed/private schema/table; application receives only a credential reference. Encrypt provider secret with AES-256-GCM data key; wrap data key with managed KMS key in production. Local dev key injected from local secret. Never store plaintext or return secret after save. Rotation and audit are required.

Supabase Vault is suitable for database-side secrets but is not selected as end-user BYOK store.

## Storage lifecycle

Private by default. MIME/size allowlists, content sniffing, malware scan, isolated parsing, tenant path policy, signed URL TTL, retention/deletion and orphan cleanup. Do not execute uploaded files.

## Edge Function constraints

Short operations only. Durable agent loops, CPU-heavy parsing and long media jobs use workers.

## Approval gates

Remote project provisioning/linking, production migration, KMS selection, data region, auth methods, retention and backups require explicit owner approval. Phase 03 implements the local schema only.

# NEXORA AI Technical Specifications

**Version:** 1.0  
**Status:** Architecture specification; implementation pending  
**Scope:** API contracts, domain boundaries, tenancy, data design, runtime and operational standards.

## 1. System context and runtime boundaries

The browser communicates with the Next.js application. The frontend calls the FastAPI application API over HTTPS. FastAPI verifies the user's Supabase access token, resolves the active workspace, authorizes the requested resource and invokes domain services. AI requests pass through the model router and provider adapters. Long-running work is submitted to workers; the API returns a job/execution identifier and clients poll or subscribe to status updates.

The frontend must never call model providers directly with platform credentials. The frontend must not be trusted to enforce workspace permissions.

## 2. Domain modules and ownership

| Module | Owns | Must not own |
|---|---|---|
| Identity | Profile projection, session context | Password/session internals owned by Supabase Auth |
| Workspace | Workspaces, memberships, invitations, roles | Provider execution |
| Conversation | Threads, messages, attachments metadata | Provider-specific SDK logic |
| Provider | Provider connections and credential references | UI state |
| Model catalog | Model metadata and capability snapshots | User authorization decisions |
| Router | Routing policies, fallback decisions | Billing plan mutation |
| Agent | Agent definitions, versions, executions | Arbitrary unrestricted host execution |
| Workflow | Graph definitions, schedules, executions | Direct database access from UI |
| Knowledge | Documents, chunks, embeddings, ingestion status | Cross-workspace retrieval |
| Integration | Integration definitions, scoped connections | Unbounded secret exposure |
| Usage | Usage events, cost estimates, quotas | Provider-specific prompt construction |
| Billing | Plans, subscriptions, invoices | Raw provider API credentials |
| Governance | Audit and security events | User-editable authorization claims |

Each module exposes application-service interfaces. Modules should not import each other's private persistence internals.

## 3. API standards

### Base conventions
- Base path: /api/v1
- Content type: application/json except upload endpoints and SSE.
- Authentication: Authorization: Bearer <Supabase access token>.
- IDs: UUID unless an external provider identifier must be preserved.
- Timestamps: ISO 8601 UTC.
- Pagination: cursor-based for large or changing collections.
- Mutating requests: support Idempotency-Key where retries could duplicate an operation.
- Every request gets a server-generated request_id; propagate it to logs and worker jobs.
- Validate request bodies, query parameters and path identifiers with typed schemas.
- Publish OpenAPI and keep examples in sync with schemas.

### Standard success response
```json
{
  "success": true,
  "data": {},
  "meta": {
    "request_id": "uuid",
    "timestamp": "2026-01-01T00:00:00Z"
  }
}
```

### Standard error response
```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested resource was not found.",
    "details": []
  },
  "meta": {
    "request_id": "uuid"
  }
}
```

Do not return stack traces, SQL errors, secret values or provider raw error payloads to clients. Map internal exceptions to stable public error codes.

### Initial endpoint map

| Area | Method and path | Purpose |
|---|---|---|
| Health | GET /health/live | Process liveness |
| Health | GET /health/ready | Dependency readiness |
| Profile | GET /me | Current user profile |
| Workspaces | GET /workspaces | List memberships |
| Workspaces | POST /workspaces | Create workspace |
| Workspaces | GET /workspaces/{workspace_id} | Workspace detail |
| Members | GET /workspaces/{workspace_id}/members | List members |
| Members | POST /workspaces/{workspace_id}/invitations | Invite member |
| Providers | GET /providers | Provider catalog |
| Connections | POST /workspaces/{workspace_id}/provider-connections | Create provider connection |
| Models | GET /models | Available model catalog |
| Conversations | POST /workspaces/{workspace_id}/conversations | Create conversation |
| Conversations | GET /workspaces/{workspace_id}/conversations | List conversations |
| Messages | POST /workspaces/{workspace_id}/conversations/{id}/messages | Submit message |
| Messages | GET /workspaces/{workspace_id}/conversations/{id}/events | SSE response stream |
| Agents | POST /workspaces/{workspace_id}/agents | Create agent |
| Agent runs | POST /workspaces/{workspace_id}/agents/{id}/runs | Start agent run |
| Executions | GET /workspaces/{workspace_id}/executions/{id} | Execution status |
| Knowledge | POST /workspaces/{workspace_id}/knowledge-bases | Create knowledge base |
| Documents | POST /workspaces/{workspace_id}/documents | Register/upload document |
| Usage | GET /workspaces/{workspace_id}/usage | Usage summary |

This is an initial contract map, not a claim that these endpoints exist. Add workflow, research, integrations and billing endpoints in their delivery phases.

### HTTP status conventions
- 200: successful read or command with immediate result.
- 201: resource created.
- 202: accepted asynchronous execution.
- 204: successful operation with no response body.
- 400: malformed request.
- 401: missing or invalid authentication.
- 403: authenticated but not authorized.
- 404: missing or deliberately undisclosed resource.
- 409: state conflict or idempotency conflict.
- 422: schema or domain validation failure.
- 429: rate or quota limit.
- 502/503: upstream provider or dependency unavailable.
- 500: unexpected internal failure.

## 4. Streaming contract

Use Server-Sent Events for initial one-way assistant response streaming. Define event types:
- message.started
- message.delta
- message.completed
- message.failed
- usage.updated
- execution.requires_approval

Each event carries event_id, request_id, conversation_id and timestamp where applicable. Send heartbeats, support client reconnect using Last-Event-ID where feasible, and provide explicit cancellation. Never treat a client disconnect as proof that a provider operation was cancelled; propagate cancellation to the provider/worker and record final state.

## 5. Authentication and authorization flow

1. User authenticates through Supabase Auth.
2. Frontend obtains the current access token through the supported Supabase client.
3. Frontend sends the token to FastAPI over TLS.
4. FastAPI validates token signature and standard claims using the project's supported verification method.
5. Backend resolves user identity from the verified subject; do not trust user-supplied user IDs.
6. Backend resolves requested workspace membership and role from authoritative records.
7. Domain service checks resource ownership and action permission.
8. Database RLS independently constrains exposed table access.
9. Audit security-sensitive operations.

Never authorize using user-editable auth metadata. Avoid trusting workspace_id in request payloads without a membership check. Service/secret-role credentials bypass ordinary RLS expectations and must remain confined to narrowly scoped server-side operations.

## 6. Multi-tenant authorization model

### Workspace model
A user may belong to many workspaces. Every workspace-owned row includes workspace_id. Membership records connect auth user IDs to workspace IDs and role assignments.

### Initial role model
- owner: full workspace control, transfer and deletion.
- admin: membership, configuration and resource administration, except owner-only actions.
- developer: developer-facing configuration and execution capabilities.
- member: normal workspace resource creation and use.
- viewer: read-only access to explicitly shared resources.

Define action-level permission matrices before coding; role names alone are not enforcement.

### Database policy pattern
For each tenant table:
- Enable RLS.
- SELECT policy verifies the caller is a member of the row's workspace and has read permission.
- INSERT policy checks membership and allowed role, and WITH CHECK binds the new row to an authorized workspace.
- UPDATE policy uses USING for existing-row access and WITH CHECK to ensure the row remains in an authorized workspace.
- DELETE policy checks an appropriate role.
- Add tests for cross-workspace IDs and forged workspace_id values.

Example conceptual predicate (adapt to actual schema and current Supabase guidance):
```sql
exists (
  select 1
  from public.workspace_members wm
  where wm.workspace_id = target_table.workspace_id
    and wm.user_id = (select auth.uid())
    and wm.status = 'active'
)
```
This is illustrative, not a ready-to-run migration. Review policy recursion, grants, indexes and helper-function security before implementation.

## 7. Data architecture and invariants

### Core relationships
- auth.users 1:1 profiles.
- profiles many-to-many workspaces through workspace_members.
- workspaces 1:N conversations, agents, workflows, knowledge bases, integrations and usage records.
- conversations 1:N messages.
- agents 1:N agent_versions and agent_executions.
- workflows 1:N workflow_versions and workflow_executions.
- knowledge_bases 1:N documents; documents 1:N chunks.
- provider_connections belong to a workspace or an explicitly supported user scope.
- audit_logs record actor, workspace, action, target and outcome.

### Required invariants
- Workspace-owned rows cannot change workspace ownership through ordinary update.
- Foreign keys prevent orphaned domain records.
- Unique constraints prevent duplicate membership and version numbers.
- Soft deletion is explicit; retention and hard-delete workflows are defined.
- Usage events are append-oriented and reconciled.
- Execution state transitions are validated.
- Embeddings retain model/version metadata so re-embedding is manageable.

### Index strategy
Create indexes based on actual query patterns:
- workspace_id + created_at for tenant lists.
- workspace_id + status for operational queues.
- conversation_id + created_at for messages.
- workspace_id + normalized name for searchable resources.
- document_id + chunk index for document chunks.
- vector index selected based on pgvector version, distance metric and measured recall/latency.
Avoid speculative indexes before measuring.

## 8. AI provider and model abstraction

### Provider adapter responsibilities
- Convert canonical requests to provider-specific request formats.
- Map provider stream chunks into canonical events.
- Normalize errors and retryability.
- Expose provider/model capability metadata.
- Report usage and provider request identifiers.
- Apply timeout, cancellation and retry policy.
- Redact credentials and sensitive headers.

### Canonical request concepts
- model_id
- messages / input content
- system instructions
- tools and tool-choice policy
- response format
- modality inputs
- generation parameters
- timeout and cancellation context
- trace/request metadata

Do not force every provider to support every field. Adapter capability validation must fail clearly before dispatch.

### Routing sequence
1. Authenticate and authorize workspace.
2. Resolve requested model or routing policy.
3. Filter models by capabilities, availability, workspace policy and budget.
4. Select candidate using explicit policy (user choice, quality, latency, cost or availability).
5. Invoke adapter.
6. Retry/fallback only for classified retryable failures and only if policy permits.
7. Stream response and persist conversation events.
8. Record token/usage/cost estimate and provider metadata.
9. Reconcile provider usage when authoritative usage arrives.

Never silently change a user's explicitly selected model unless the UI and policy disclose fallback behavior.

## 9. Agent and workflow execution safety

Agent executions are state machines: queued → running → waiting_for_approval / completed / failed / cancelled. Persist state transitions and append execution events.

Every tool definition includes:
- stable tool identifier and version
- input/output schema
- permission scope
- timeout and resource limits
- idempotency behavior
- risk classification
- approval requirement
- audit requirements

High-impact tools require explicit user approval. Workers execute in isolated environments with bounded CPU, memory, time, output and network access. Retrieved content and tool output are untrusted inputs, not system instructions.

## 10. Background task contract

A job envelope includes job_id, workspace_id, actor_id, job_type, resource_id, idempotency_key, attempt, created_at and trace_id. Validate tenant context when a worker loads resources; do not rely solely on queue payload claims.

Use bounded retries with exponential backoff and jitter for transient errors. Do not retry permanent validation/authorization failures. Provide cancellation and dead-letter handling. Persist durable execution records in PostgreSQL; Redis is transport/coordination.

## 11. Error taxonomy and resilience

Public codes should include VALIDATION_ERROR, UNAUTHENTICATED, FORBIDDEN, RESOURCE_NOT_FOUND, CONFLICT, RATE_LIMITED, QUOTA_EXCEEDED, PROVIDER_TIMEOUT, PROVIDER_UNAVAILABLE, PROVIDER_REJECTED, EXECUTION_FAILED and INTERNAL_ERROR.

Use explicit timeouts and circuit-breaking for unstable upstreams. Apply retries only to idempotent or deduplicated operations. Keep fallback policy configurable per workspace and model request.

## 12. Logging, metrics and tracing

Structured logs should include timestamp, severity, service, environment, request_id, trace_id, workspace_id (where safe), actor_id (where safe), route, duration, status and error_code. Never log raw API keys, authorization headers or unrestricted user documents/messages.

Metrics:
- API request rate, p50/p95/p99 latency and error rate.
- Provider latency, availability, rate limits and fallback counts.
- Tokens, estimated cost and reconciled cost by workspace/model.
- Worker queue depth, wait time, retries and dead letters.
- Agent/workflow completion, failure and approval wait time.
- Database pool saturation and query latency.

Use OpenTelemetry-compatible traces across API, queue, worker and provider adapter boundaries. Establish retention and access policies for telemetry.

## 13. Security, privacy and compliance readiness

- TLS for all deployed network traffic.
- RLS and backend authorization for all tenant resources.
- Private storage buckets and short-lived signed URLs.
- Secrets manager or reviewed envelope-encryption design.
- Key rotation and credential revocation.
- Strict CORS, request size limits and rate limits.
- SSRF protection for URL tools and integrations.
- Sandboxed code execution; no host filesystem access.
- Prompt injection defenses and explicit tool allowlists.
- Audit trails for membership, credential and administrative changes.
- Data retention, export and deletion workflows.
- Backup and restore drills.
- Security review before public launch.

This architecture does not establish legal compliance or certification by itself.

## 14. Non-functional targets

Proposed targets to validate with load tests:
- Non-AI API p95 < 500 ms under a defined initial load.
- API availability objective 99.9% after production topology is selected.
- No cross-tenant reads or writes in authorization test suite.
- Long-running jobs recover safely after worker restart.
- AI streaming begins promptly after upstream provider emits data.
- Usage and cost records are traceable to workspace, model and execution.

External provider performance is reported separately from platform performance.

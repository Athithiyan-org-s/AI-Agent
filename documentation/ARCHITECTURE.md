# NEXORA AI System Architecture

**Version:** 1.0  
**Status:** Proposed baseline; implementation pending.

## 1. Vision

NEXORA AI is a multi-tenant AI SaaS platform for unified multi-provider chat, model routing, autonomous agents, business workflows, research, document intelligence, integrations and team collaboration.

## 2. Architecture principles

- Start with a modular monolith and separate background workers.
- Separate presentation, application services, AI orchestration, persistence and background execution.
- Use provider-independent adapters and capability-aware model metadata.
- Enforce tenant isolation in backend authorization and database RLS.
- Keep secrets server-side and apply least privilege.
- Use asynchronous jobs for long-running work.
- Version APIs and test module boundaries.
- Extract microservices only when scale or operational ownership justifies it.

## 3. High-level architecture

```mermaid
flowchart TB
 U[Users and organizations]
 subgraph P[Presentation]
  WEB[Next.js and React]
 end
 subgraph APP[Application]
  API[FastAPI]
  AUTH[Authentication and authorization]
  DOMAIN[Workspace and product services]
 end
 subgraph AI[AI orchestration]
  ROUTER[Model catalog and router]
  ADAPTER[Provider adapters]
  AGENT[Agent runtime and tools]
  FLOW[Workflow engine]
  RAG[Research and RAG]
 end
 subgraph DATA[Data services]
  PG[(Supabase PostgreSQL)]
  V[(pgvector)]
  S[Supabase Storage]
  REDIS[(Redis)]
 end
 subgraph JOBS[Background execution]
  Q[Task queue]
  W[Workers and scheduler]
 end
 EXT[External AI providers and integrations]
 U --> WEB --> API
 API --> AUTH
 API --> DOMAIN
 DOMAIN --> ROUTER
 DOMAIN --> AGENT
 DOMAIN --> FLOW
 DOMAIN --> RAG
 ROUTER --> ADAPTER --> EXT
 DOMAIN --> PG
 RAG --> V
 DOMAIN --> S
 DOMAIN --> REDIS
 FLOW --> Q
 AGENT --> Q
 Q --> W
 W --> PG
 W --> EXT
```

## 4. Component boundaries

### Frontend — Next.js, React, TypeScript
Owns rendering, navigation, forms, client interaction state, streaming presentation, upload UX and accessibility. It is not a trusted authorization boundary and must not hold provider secrets or privileged Supabase keys.

### Application backend — Python FastAPI
Owns request validation, token verification, workspace authorization, business rules, orchestration entry points, usage accounting, credential access, rate limits, audit events and job submission. Keep route handlers thin; domain services hold business logic.

### AI engine
Owns provider registry, model catalog, capability metadata, routing policies, provider adapters, agent execution, tool registry, workflow execution, memory retrieval, RAG and evaluations. Preserve provider-specific capabilities where a common interface cannot represent them.

### Data layer
Supabase PostgreSQL is the authoritative relational store. Supabase Auth supplies identity. Supabase Storage stores objects; PostgreSQL stores metadata and access relationships. pgvector supports embeddings and similarity search. Redis is transient cache, queue coordination and rate limiting—not authoritative business storage.

### Workers
Workers execute document ingestion, embeddings, research, agent runs, workflows and schedules. Jobs need bounded retries, timeouts, cancellation, status tracking and idempotent handlers.

## 5. Frontend module map

Authentication; workspaces; dashboard; chat; provider connections and model catalog; Agent Studio; Workflow Studio; research; document intelligence; coding and creative workspaces; integrations; analytics; billing; settings.

Suggested structure:

```text
frontend/
  app/ (marketing)/ (auth)/ (dashboard)/ api/
  components/ ui/ layout/ shared/
  features/ auth/ workspaces/ chat/ models/ agents/ workflows/
            research/ documents/ integrations/ analytics/ billing/
  hooks/ lib/ api/ supabase/ validation/
  stores/ types/ tests/
```

## 6. Backend module map

```text
backend/
  app/
    main.py
    api/v1/
    core/
    middleware/
    modules/
      users/ workspaces/ conversations/ providers/ models/
      agents/ workflows/ research/ documents/ memory/
      integrations/ usage/ billing/
    repositories/
    schemas/
    services/
    tests/
```

Repositories isolate persistence; services implement domain use cases; schemas define transport contracts; API routes handle protocol-level work.

## 7. AI engine structure

```text
ai-engine/
  providers/ base.py openai/ anthropic/ google/ deepseek/
             mistral/ xai/ groq/ openrouter/ ollama/
  registry/
  model_router/
  agents/ runtime/ planner/ executor/ evaluation/
  tools/
  workflows/
  memory/
  rag/
  research/
  evaluations/
  tests/
```

Provider and gateway categories remain distinct. Model capabilities, versions, modalities, context limits, streaming, tool support, pricing metadata and availability are model-specific and can change.

## 8. Multi-tenant data model

A user can belong to multiple workspaces. Workspace-owned records carry a workspace identifier and are accessible only after membership and role checks.

Core entities:
- Identity: profiles.
- Tenancy: workspaces, workspace_members, workspace_invitations, roles.
- Providers: ai_providers, provider_connections, ai_models, model_capabilities, routing_policies.
- Chat: conversations, messages, attachments.
- Agents: agents, agent_versions, agent_tools, agent_executions, execution_steps.
- Workflows: workflows, versions, nodes, edges, executions, execution_logs.
- Knowledge: knowledge_bases, documents, document_chunks, embeddings, processing_jobs.
- Memory: memories, memory_events, memory_settings.
- Integrations: integrations, user_integrations, plugin_registry, plugin_installations.
- Commercial: usage_logs, model_costs, plans, subscriptions, invoices, credit_transactions.
- Governance: audit_logs, security_events, API_keys.

Use UUIDs, foreign keys, timestamps, constraints and workload-appropriate indexes. Never treat a client-supplied workspace_id as proof of access.

## 9. API conventions

- Versioned REST base path: /api/v1.
- JSON request and response payloads.
- Bearer access tokens verified by the backend.
- FastAPI-generated OpenAPI.
- Server-Sent Events (SSE) for one-way AI streaming initially.
- WebSockets only where bidirectional real-time communication is required.
- Pagination, request correlation IDs and idempotency keys for retry-sensitive commands.
- Consistent error envelope; no stack traces or secrets in client responses.

Success envelope:

```json
{"success":true,"data":{},"meta":{"request_id":"uuid","timestamp":"ISO-8601"}}
```

Error envelope:

```json
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"The request is invalid.","details":[]},"meta":{"request_id":"uuid"}}
```

## 10. Identity and authorization

Supabase Auth handles sign-in, verification, recovery and sessions. The backend verifies access tokens using supported JWT verification and signing-key validation. Authorization combines workspace membership, role and resource-level permissions.

Initial roles: owner, admin, developer, member and viewer. Define the exact permission matrix before implementation.

Enable RLS on exposed application tables. Policies verify actual membership and required role. UPDATE policies require USING and WITH CHECK. Never trust user-editable auth metadata for authorization. Privileged Supabase keys remain server-side.

## 11. Background processing

Use Redis with a Python task-processing framework selected during implementation. Require job IDs, bounded retries with backoff, timeouts, cancellation, dead-letter handling, status tracking, tenant context and idempotent handlers. Persist durable business job state in PostgreSQL where required; Redis is not the source of truth.

## 12. Error handling and observability

Normalize errors into stable application codes: validation, authentication, authorization, provider, rate-limit, resource, execution, infrastructure and internal. Retry only transient and safe operations.

Use structured JSON logs, request IDs and distributed tracing. OpenTelemetry is the instrumentation direction. Track request latency/error rates, provider latency/availability, token usage/cost, routing/fallback, worker queue depth and job outcomes. Do not log credentials or unnecessary user content.

## 13. Security and scalability

- Tenant-aware authorization in backend and RLS.
- Least privilege for database and integration credentials.
- Secret manager or envelope encryption for provider credentials.
- No privileged keys in browser bundles or committed files.
- Input/output validation, rate limiting and safe CORS.
- Prompt-injection-aware tool boundaries and untrusted document handling.
- Sandboxed code/tool execution with CPU, memory, time and network limits.
- SSRF protection for URL fetching.
- Audit sensitive administrative and credential events.
- Independently scale frontend, API and workers.
- Optimize measured database workloads.
- Define quotas and cost budgets for model and agent execution.

## 14. Deployment

Development uses isolated local frontend/backend processes and a dedicated Redis instance, with the dedicated Supabase project for managed database services. Staging and production use separate credentials and data environments. Docker provides reproducible application and worker packaging. Hosting, region, CDN, secrets manager and CI/CD provider remain decisions for deployment planning.

## 15. Quality attributes

Proposed targets, to validate under a defined load profile:
- Ordinary non-AI API p95 latency objective: <500 ms.
- Stream AI output as soon as provider chunks arrive.
- Recover retryable background work after worker interruption.
- Initial production availability objective: 99.9%, subject to hosting design.
- Zero unauthorized cross-workspace access in security tests.
- Automated unit, integration, security and end-to-end tests.

External provider latency and availability are measured separately.

## 16. Acceptance

Before implementation, review module boundaries, tenant model, token verification, RLS strategy, API conventions, provider adapter contract, queue reliability, secret handling, environment separation and testing strategy.

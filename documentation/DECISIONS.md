# NEXORA AI Architecture Decision Records

These initial decisions form the proposed baseline and should be revisited when new evidence or operational needs arise.

## ADR-001 — Modular monolith first
**Decision:** Begin with a modular monolith and separate background workers.  
**Reason:** Strong boundaries are needed, but early microservices add deployment, networking, observability and consistency costs before independent scaling needs are demonstrated.  
**Consequences:** Enforce module boundaries. Extract services only when scaling, reliability or ownership justifies it.

## ADR-002 — Next.js and FastAPI
**Decision:** Use Next.js/React/TypeScript for the web application and Python FastAPI for application and AI services.  
**Reason:** Rich web UI ecosystem and broad Python AI/data ecosystem.  
**Consequences:** Define typed API contracts and avoid duplicating business rules in the frontend.

## ADR-003 — Supabase PostgreSQL
**Decision:** Use the dedicated Supabase project for PostgreSQL, Auth, Storage and pgvector.  
**Reason:** Consolidated managed data services for initial development.  
**Consequences:** RLS, grants, migrations, backups and project isolation require explicit design and verification. Verify current Supabase documentation before implementation.

## ADR-004 — Shared database with logical tenant isolation
**Decision:** Start with shared PostgreSQL tables keyed by workspace and protected by RLS plus backend authorization.  
**Reason:** Manageable initial operations.  
**Consequences:** Tenant isolation is a release-blocking security property. Dedicated tenant databases remain a future option.

## ADR-005 — Provider adapter architecture
**Decision:** Integrate providers through adapters and a capability-aware model registry.  
**Reason:** Provider formats, tools, modalities, pricing and availability differ and change.  
**Consequences:** Normalize common behavior while preserving provider-specific capabilities.

## ADR-006 — REST and SSE initially
**Decision:** Use versioned REST APIs and SSE for one-way AI streaming; add WebSockets only for bidirectional use cases.  
**Reason:** Simpler initial request/response and streaming.  
**Consequences:** Define reconnect, cancellation, event framing and stream error behavior.

## ADR-007 — Redis for transient coordination and background work
**Decision:** Use Redis with a Python task-processing framework.  
**Reason:** Document, research, agent and workflow tasks can outlive HTTP requests.  
**Consequences:** Jobs need idempotency, retries, timeouts and durable execution records in PostgreSQL where needed. Redis is not the source of truth.

## ADR-008 — Secrets stay server-side
**Decision:** Provider credentials and privileged Supabase keys are never exposed to the browser.  
**Reason:** Browser-delivered values cannot be treated as secret.  
**Consequences:** Use managed secrets or a reviewed encryption design, access controls, rotation and log redaction.

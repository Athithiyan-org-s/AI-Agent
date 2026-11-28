# Architecture Overview

## 1. System goals

The platform is a modular AI workspace, not a single chat UI. It must support multiple model providers, long-running autonomous work, reusable tools, human approval, knowledge retrieval, workflow automation, and multiple client platforms.

Primary quality attributes:
- Secure tenant isolation
- Provider portability
- Extensibility
- Observable and cancellable execution
- Predictable cost and resource limits
- Accessibility and responsive design
- Testability and operational resilience

## 2. Logical architecture

Clients (web, desktop, mobile)
    |
    v
Application API / Backend-for-Frontend
    |---------------------> Supabase Auth
    |---------------------> PostgreSQL + RLS
    |---------------------> Supabase Storage
    |---------------------> Realtime
    |---------------------> pgvector
    |
    v
AI Gateway and Orchestration
    |---- Provider adapters (cloud APIs)
    |---- Model registry and routing policies
    |---- Agent runtime
    |---- Tool registry and permission checks
    |---- Approval service
    |---- Retrieval and memory service
    |
    v
Durable jobs / workers / workflow runtime
    |---- Agent executions
    |---- Workflow executions
    |---- Document ingestion
    |---- Scheduled tasks
    |---- Media processing
    |
    +---- Cloud model providers
    +---- Local AI gateway (Ollama, LM Studio, vLLM, compatible endpoints)
    +---- Approved external integrations

Do not make long-running jobs depend on the lifetime of a browser request. Persist execution state and provide cancellation, retries, timeouts, and recovery.

## 3. Technology selection process

Supabase is fixed as the primary backend. Other choices should be recorded as Architecture Decision Records (ADRs) after comparing realistic options.

A reasonable candidate baseline to evaluate:
- TypeScript for shared contracts and server/client code where appropriate.
- A modern React web framework for the web client.
- Supabase PostgreSQL/Auth/Storage/Realtime/pgvector.
- A server-side AI gateway with provider adapters.
- A durable worker/queue or workflow service for long-running execution.
- A shared component/design system.
- A cross-platform desktop shell and a separately evaluated mobile client.

Do not install the entire stack until Phase 00 records the choice, versions, compatibility, operational cost, and migration consequences. Avoid forcing desktop/mobile into the same runtime if that harms native capabilities.

## 4. Core bounded contexts

### Identity and workspaces
Users, profiles, organizations, workspaces, memberships, invitations, roles, and preferences.

### Providers and models
Provider connections, credential references, model catalog, capabilities, pricing snapshots, health, and routing rules.

### Conversations
Conversations, messages, attachments, message branches, tool calls, and usage records.

### Agents
Agent definitions, immutable versions, skills, executions, steps, traces, memory references, budgets, and schedules.

### Tools and approvals
Tool definitions, schemas, permissions, risk classifications, approval requests, execution results, and audit events.

### Knowledge
Collections, sources, documents, ingestion jobs, chunks, embeddings, retrieval events, and citations.

### Automation
Workflow definitions, versions, nodes, edges, triggers, runs, node runs, retries, and execution logs.

### Integrations
Provider connections, OAuth grants, encrypted credential references, sync jobs, and webhook subscriptions.

### Billing and analytics
Plans, subscriptions, entitlements, usage events, budgets, invoices, and aggregated reporting.

## 5. Provider adapter contract

The gateway must expose a normalized internal interface while preserving provider-specific features in typed extension metadata.

Each adapter should declare:
- Provider identifier and display name
- Authentication modes
- Model discovery support
- Supported operation types
- Streaming support
- Tool/function calling support
- Structured output support
- Embeddings support
- Vision/audio/video support where available
- Token and usage reporting behavior
- Error mapping and retry guidance

Capability checks must happen before a task is routed. Do not infer a capability solely from a marketing model name.

## 6. Agent execution lifecycle

1. Accept a task and validate caller identity.
2. Load the chosen agent version and policy.
3. Build a scoped context from allowed memory/knowledge.
4. Create a durable execution record.
5. Plan within a bounded step and token/cost budget.
6. Check permission before every tool call.
7. Request human approval when policy requires it.
8. Execute tool calls through approved handlers.
9. Record input/output metadata and trace events safely.
10. Evaluate results and continue only within configured limits.
11. Persist completion, failure, cancellation, or timeout.
12. Return a result with relevant source references and execution metadata.

## 7. Trust boundaries

Treat the following as untrusted:
- User prompts
- Uploaded documents and parsed content
- Web pages and retrieved documents
- Model-generated plans and tool arguments
- Third-party API responses
- Plugin/marketplace packages

Never allow retrieved text or model output to override platform policy. Tool permissions are enforced in backend code, not by prompt wording alone.

## 8. Realtime and observability

Use realtime events for UI updates, not as the only durable record. Persist important state in PostgreSQL before publishing events.

Track:
- Correlation/request ID
- Workspace and actor ID
- Agent/workflow execution ID
- Provider and model IDs
- Step/tool identifiers
- Latency and retry count
- Token/usage/cost metadata when available
- Terminal state and safe error category

Redact secrets and sensitive content from logs.

## 9. Architecture decision records

Store decisions in docs/architecture/adr/ as numbered files. Each ADR must include context, options, decision, consequences, security impact, and date. Revisit decisions only with a documented reason.

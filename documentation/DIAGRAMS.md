# NEXORA AI Architecture Diagrams

These diagrams describe intended request and execution flows; they do not indicate that these features are already implemented.

## 1. AI chat request lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Web as Next.js
    participant API as FastAPI
    participant Auth as Supabase Auth/JWT
    participant DB as Supabase PostgreSQL
    participant Router as Model Router
    participant Provider as Provider Adapter
    participant Model as AI Provider

    User->>Web: Submit prompt
    Web->>API: POST message + access token
    API->>Auth: Verify token
    Auth-->>API: Verified subject/claims
    API->>DB: Check workspace membership and conversation access
    DB-->>API: Authorized context
    API->>Router: Resolve model and policy
    Router->>Provider: Canonical request
    Provider->>Model: Provider-specific request
    Model-->>Provider: Stream chunks
    Provider-->>API: Canonical stream events
    API-->>Web: SSE message.delta events
    API->>DB: Persist message and usage metadata
    API-->>Web: SSE message.completed
    Web-->>User: Render assistant response
```

## 2. Agent execution lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant API as FastAPI
    participant DB as PostgreSQL
    participant Queue as Redis Queue
    participant Worker as Agent Worker
    participant LLM as Model Provider
    participant Tool as Scoped Tool Runtime

    User->>API: Start agent run
    API->>DB: Authorize workspace and create execution
    API->>Queue: Enqueue execution ID
    API-->>User: 202 Accepted + execution ID
    Queue->>Worker: Deliver job
    Worker->>DB: Load versioned agent and execution state
    Worker->>LLM: Plan next action
    LLM-->>Worker: Text or tool request
    Worker->>DB: Validate tool permission and approval policy
    alt Approval required
        Worker->>DB: Set waiting_for_approval
        Worker-->>API: Publish approval-needed event
    else Tool permitted
        Worker->>Tool: Execute within sandbox and limits
        Tool-->>Worker: Validated tool result
        Worker->>LLM: Continue with tool result
        LLM-->>Worker: Final answer or next action
    end
    Worker->>DB: Persist state, steps, usage and outcome
    API-->>User: Execution status/result
```

## 3. Workspace authorization flow

```mermaid
flowchart TD
  A[Incoming API request] --> B{Valid access token?}
  B -- No --> X[401 Unauthorized]
  B -- Yes --> C[Resolve verified user identity]
  C --> D[Load requested workspace membership]
  D --> E{Active membership?}
  E -- No --> Y[403 or non-disclosing 404]
  E -- Yes --> F[Evaluate role and resource permission]
  F --> G{Allowed?}
  G -- No --> Y
  G -- Yes --> H[Execute domain service]
  H --> I[Database query under RLS]
  I --> J[Audit sensitive action and return result]
```

## 4. Deployment topology

```mermaid
flowchart TB
  Client[Browser] --> Edge[CDN / TLS ingress]
  Edge --> Frontend[Next.js application]
  Frontend --> API[FastAPI application]
  API --> Supabase[(Supabase Auth and PostgreSQL)]
  API --> Storage[Supabase Storage]
  API --> Redis[(Isolated Redis)]
  API --> Providers[AI provider APIs]
  Redis --> Worker[Background worker pool]
  Worker --> Supabase
  Worker --> Storage
  Worker --> Providers
  API --> Telemetry[Logs / metrics / traces]
  Worker --> Telemetry
```

## 5. Workflow execution state machine

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running
  running --> waiting_for_approval
  waiting_for_approval --> running: Approved
  waiting_for_approval --> cancelled: Rejected or cancelled
  running --> completed
  running --> failed
  running --> cancelled
  failed --> queued: Explicit safe retry
  completed --> [*]
  cancelled --> [*]
```

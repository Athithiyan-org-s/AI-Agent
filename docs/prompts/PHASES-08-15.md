# Sequential Implementation Prompts — Phases 08–15

Run one phase at a time. Follow AGENTS.md and docs/roadmap.md. Every backend operation must be authenticated and tenant-scoped.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## Phase 08 — AI Chat

Implement persistent conversations, messages, folders, search, pin/archive/rename/delete, model selection, streaming, stop/cancel, markdown, code highlighting, edit/regenerate, branching, attachments, image/document input where supported, export, and usage display. Persist message lifecycle and usage metadata. Handle provider timeouts, rate limits, partial streams, cancellation, and retry without duplicate messages. Enforce RLS throughout the real connected-provider chat path.

## Phase 09 — Model comparison and routing

Allow a user to select 2–4 accessible models and submit one prompt. Run independent parallel requests with bounded concurrency, independent streams, per-model status, latency, token/cost metadata, partial failure handling, and cancellation. Add user preference/rating and optional judge evaluation for accuracy, completeness, clarity, relevance, and instruction following. Explain that model judging is advisory. Enforce workspace budgets and do not start calls to inaccessible models.

## Phase 10 — Agent Studio and runtime

Implement agent CRUD, versioning, instructions, model, tools, knowledge scope, memory settings, permissions, budget, max steps, timeout, retry limit, schedule, and visibility. Implement durable executions with plan/execute/observe/evaluate/complete states, persisted step traces, bounded retries, cancellation, and safe error reporting. The runtime must check permissions before each tool call and enforce limits server-side. Include a real provider-backed integration path.

## Phase 11 — Tool registry and approval center

Create typed tool schemas, versioned handlers, categories, authentication references, risk classifications, timeout, permission policies, and audit events. Implement approval requests with action summary, parameters preview, requesting agent, expected effect, risk, expiry, decision actor, and terminal status. Enforce approval in the execution service, not just the UI. Sensitive/destructive/financial/external actions require explicit approval by default. Reject expired, modified, duplicated, replayed, or rejected requests; execute only valid approved requests.

## Phase 12 — Knowledge and memory

Implement secure upload and ingestion for PDF, DOCX, TXT, Markdown, CSV, XLSX, images, and URLs as appropriate to the approved parser stack. Validate MIME type, extension, size, checksum, ownership, and parser sandbox. Use durable ingestion jobs. Implement text extraction, chunking, embeddings, pgvector, hybrid search, scoped retrieval, citations, collection management, memory policies, and deletion. Apply tenant filtering before vector similarity search. Deny cross-workspace retrieval and map citations to authorized sources.

## Phase 13 — Multi-agent collaboration

Implement team definitions, agent roles, coordinator/planner, task decomposition, dependencies/DAG, bounded parallel execution, scoped shared context, task messages, progress, retries, synthesis, and failure handling. Prevent circular delegation, unbounded recursion, duplicate task creation, and budget bypass. Enforce each agent's own permissions and the caller's maximum privilege. Provide trace visualization.

## Phase 14 — Workflow automation

Implement a visual node editor with typed nodes and edges, validation, draft/published versions, manual/schedule/webhook triggers, AI/model/agent/tool/HTTP/condition/loop/data/file/approval/notification/output nodes. Execute only on durable backend workers. Persist execution and node states, retries, idempotency keys, timeout, cancellation, pause/resume, recovery, and logs. Validate graph cycles and unsafe configurations. Implement durable workflow resumption after worker failure.

## Phase 15 — Research, coding, documents, and data modules

Implement specialized modules using the shared provider gateway, tools, knowledge, and agent runtime:

- Research: search, source review, evidence summary, citations, report export.
- Coding: repository context, code explanation, debugging, refactoring, review, tests; require explicit permission before writing to repositories or executing commands.
- Documents: create, summarize, rewrite, translate, analyze, export.
- Data: CSV/XLSX upload, schema preview, analysis, SQL assistance, charting, export.

Clearly label source provenance and uncertainty. Sandbox untrusted file parsing and code execution. Provide graceful unsupported-capability states.

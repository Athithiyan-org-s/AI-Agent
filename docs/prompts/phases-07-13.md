# Prompts — Phases 07–13

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## 07 Model Hub

Provider-aware catalog, dynamic discovery where supported, custom models, truthful capability metadata, search/filter/favorites/recent/details/status/pricing. Static catalogs are not authoritative.

## 08 Chat

CRUD conversations, folders, archive/pin/search, model selection, streaming/cancel, Markdown/code, attachments, vision when supported, web search/tools, edit/regenerate/branch, export/share, context, usage/cost, retry/error handling. Supabase persistence with RLS. No mock responses.

## 09 Compare

2–4 models in parallel, independent streaming, partial failures, latency/usage/cost, rating, optional AI judge, user-controlled synthesis. Cancellation and budgets.

## 10 Agent Studio

Agent CRUD/versioning, objective/instructions, model, tools, knowledge, memory, permissions, budgets, limits, output format, triggers/schedules. Runtime: plan, permission check, execute, observe, evaluate, continue/retry/complete. Traces, tool calls, errors and cost. Pause/resume/cancel where supported. Loop and cost limits.

## 11 Tools/Approvals

Tool JSON schemas, category/version/handler/risk/permissions/timeout/auth/validation/logs. Approval states and preview with agent, action, parameters, risk/impact. High/critical side effects require explicit approval. Enforcement must be server-side.

## 12 Knowledge/Memory

Supported document/URL ingestion, safe validation, parsing/OCR, chunking, embeddings, search/retrieval/citations, collections and user/workspace/agent/conversation/project scopes. Jobs/status, retention/deletion, memory controls. pgvector with access filters; enforce isolation.

## 13 Agent Teams

Team roles, task decomposition, dependencies, parallel/sequential execution, scoped shared context, communication, aggregation, synthesis, execution visualization. Prevent loops; budgets/timeouts/cancel and permission boundaries. Implement failure recovery.

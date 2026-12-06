# ADR-004: Agent Runtime

Status: Accepted direction; implementation pending migration gates.

Decision: replace the 2026-11-28 TypeScript-first runtime target with a
bounded Python runtime and durable workers. Preserve all existing TypeScript
drafts as migration references until behavioral parity is demonstrated.

The platform owns versioned agent definitions, provider-independent contracts,
persisted runs and steps, tool scopes, approvals, budgets, timeouts,
cancellation, idempotency, retry limits, output validation and audit traces.
Frameworks such as LangGraph are optional implementations behind ports, not
the authorization or execution boundary. No unrestricted shell, browser,
code execution or model-controlled authorization.

PyTorch is optional for local model and training workloads, not required for
API-based agents. C++ and CUDA inference engines are integrated through
isolated interfaces. No model inference or new tool execution is enabled by
this architecture migration.

See [Python-first migration](../PYTHON_FIRST_MIGRATION.md).

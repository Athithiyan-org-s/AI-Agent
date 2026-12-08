# ThinkFrame — Mandatory technology stack

Status: Accepted by owner, 2026-12-06. Binding final target; implementation is staged, not complete. This supersedes earlier technology alternatives and TypeScript-first decisions. See [ADR-008](adr/ADR-008-mandatory-polyglot-stack.md).

[ADR-009](adr/ADR-009-no-typescript.md) supersedes the TypeScript and Next.js target requirements below. The replacement is staged; legacy TypeScript and Next.js remain active until parity and cutover.

## Required technology by layer

- Web frontend: Python, FastAPI, server-rendered HTML/CSS, browser-native JavaScript where necessary.
- Desktop application: Rust, Tauri, with a non-TypeScript frontend bridge.
- Apple native applications: Swift, SwiftUI.
- Android native application: Kotlin, Jetpack Compose.
- Primary backend: Python, FastAPI, Pydantic.
- High-concurrency services and API gateway: Go, gRPC, API routing.
- Performance-critical services: Rust, secure execution and sandboxing.
- AI agent runtime: Python, custom agent engine, agent SDKs.
- Multi-agent orchestration: Python, LangGraph, custom orchestration.
- Model training: Python, PyTorch, Transformers.
- Local inference: C++, Python, llama.cpp, PyTorch.
- GPU computing: C++, NVIDIA CUDA.
- Database and memory: SQL, Supabase, PostgreSQL, pgvector.
- Caching and task queues: Python, Go, Redis, durable background workers.
- Infrastructure: Bash, HCL, YAML, Docker, Terraform, GitHub Actions.

Existing Node-based tooling is transitional and retained until replacements are verified. HTTPX, pytest and Python-based browser acceptance remain supported. Supporting libraries are not alternative core runtimes. Any substitution of a mandatory technology requires explicit owner approval and an ADR.

## Boundaries

Python will own rendering and browser sessions; Next.js retains its existing rendering and transitional BFF during migration. Go owns ingress and high-concurrency routing; public clients use HTTPS and internal services use gRPC. Python owns domain policy, provider adapters, AI intelligence and durable execution; Go must not duplicate business policy. Rust owns isolated execution. PostgreSQL remains authoritative for identity, RLS, audit, durable jobs, usage and results; Redis coordinates cache and dispatch, never sole job or permission authority. Use outbox, idempotency and fencing. Training and GPU inference run separately with data permissions and resource limits.

Phase 06 supports Gemini only, with the user's own API key, encrypted server-side credential references and independently verified strict-free eligibility. No 200+ model requirement, other hosted providers, aggregators or arbitrary endpoints in active scope. Preserve disabled legacy adapters and evidence. Initial live acceptance is limited to one eligible Gemini text model with a separately approved user-owned key. Additional eligible models do not become callable until individually validated and authorized.

## Delivery

All listed target technologies are required in their assigned [roadmap phases](../ROADMAP.md), not necessarily the MVP. Preserve legacy functionality until parity, security, rollback and acceptance checks pass. Keep external Phase 04/05 acceptance and release gates. No live credentials, paid usage, hosted changes, merge or deployment is authorized by this decision alone.

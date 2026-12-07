# System Design

Status: Binding target under [ADR-008](adr/ADR-008-mandatory-polyglot-stack.md); implementation in progress.

Clients (Next.js web, Tauri desktop, SwiftUI Apple, Jetpack Compose Android) use HTTPS via the browser BFF when needed. Go ingress handles authentication/routing and rate limits; internal gRPC connects to the private Python FastAPI core. Python owns domain authorization, Gemini BYOK provider policy, custom agents, LangGraph orchestration and durable workers. Rust isolates tool execution. Python/Go workers coordinate via Redis; PostgreSQL remains authoritative. Supabase Auth/RLS/Storage/Realtime and pgvector are retained. Isolated Python/PyTorch/Transformers training and C++/llama.cpp/CUDA inference are explicit local routes. Docker/Terraform/GitHub Actions govern infrastructure.

Keep legacy TypeScript paths until parity and rollback tests pass. Go and Rust are mandatory at their roadmap phases, not optional alternatives.

Modules: workspaces, providers/models, chat, compare, agents, tools/approvals, usage, later knowledge/workflows/integrations.

Auth and workspace membership validated server-side; files/model outputs/tools are untrusted; secrets stay server-only. Realtime is not source of truth.

Chat flow: auth → validation → workspace auth → model/capability → budget reservation → persist → stream → persist usage/result → settle. Durable agent: validated policy/run → dispatch → worker reauthorize → model/tool policy → approval → idempotent action → trace → limits/cancel → settle.

Supabase Postgres authoritative; RLS required; direct client only safe RLS data, sensitive operations server-side. Edge Functions short glue only.

Reliability: idempotency/outbox, leases, recovery, bounded retry, atomic budgets, concurrency limits, cancellation and redacted correlation logs.

MVP: foundation, Supabase/auth/RLS, providers/catalog, chat, compare, bounded agents/tools/approvals, usage and tests.

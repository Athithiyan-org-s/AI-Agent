# Approved Technology Stack

Status: Python-first target accepted by the owner; implementation is
incremental. The 2026-11-28 TypeScript-first decision is superseded for
new backend and AI execution work.

- Web: Next.js App Router, React, TypeScript, Tailwind, Zod and accessible UI.
- Browser BFF: existing Next.js session and streaming boundary.
- Core API: Python 3.13, FastAPI, Pydantic, HTTPX.
- Database/auth/storage/realtime: retain Supabase Postgres, RLS and SQL;
  pgvector for knowledge when required.
- Provider gateway and bounded agent runtime: Python, platform-owned policy
  and contracts. Preserve TypeScript implementations until parity.
- Durable background execution: Python workers, durable queue/workflow
  interfaces; evaluate Redis and managed workers before selection.
- AI/ML: Python, optional PyTorch and Transformers; C++/CUDA inference engines
  for local GPU workloads behind isolated adapters.
- Scale and sandboxing: Go gateway and Rust execution services when measured
  requirements justify the operational cost.
- Clients: Tauri desktop; SwiftUI on Apple; Kotlin/Jetpack Compose on Android.
- Tooling: retain pnpm/Turborepo, add pinned Python dependencies and pytest.
- Infra: Bash/YAML for automation; Docker/Terraform when deployment is approved.

The migration starts with a private Python API and opt-in profile read.
TypeScript remains the currently active web and legacy backend language.
No native, GPU, Go, Rust, training or production deployment is claimed.
See [migration plan and release gates](PYTHON_FIRST_MIGRATION.md).

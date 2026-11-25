# NEXORA AI Dependency and Tooling Specification

**Status:** Proposed dependency baseline  
**Important:** This is a technology selection, not a tested lockfile. Pin exact compatible versions when implementation begins, commit lockfiles, and review current vendor documentation and security advisories.

## 1. Frontend runtime

| Dependency | Purpose | Policy |
|---|---|---|
| Node.js LTS | Runtime and package tooling | Pin supported LTS line in project tooling |
| Next.js | App Router, server rendering and routing | Pin exact version |
| React / React DOM | UI runtime | Match versions supported by Next.js |
| TypeScript | Static typing | Strict mode |
| Tailwind CSS | Styling | Pin version compatible with chosen UI stack |
| shadcn/ui | Accessible component source patterns | Vendor components into repository; review updates |
| Radix UI | Accessible primitives used by selected components | Pin via lockfile |
| lucide-react | Icon set | Pin |
| zod | Runtime validation | Share schemas only where practical |
| React Hook Form | Form state | Use for complex forms |
| TanStack Query | Server-state caching where needed | Avoid duplicate state sources |
| Zustand | Small client state where justified | Do not use for server authorization |
| Framer Motion | Motion and transitions | Respect reduced-motion preference |
| @supabase/ssr and supabase-js | Supabase browser/server integration | Follow current Supabase SSR guidance |
| Playwright | Browser end-to-end tests | Run in CI |

Avoid adding all optional libraries by default. Use native platform capabilities where sufficient.

## 2. Backend runtime

| Dependency | Purpose | Policy |
|---|---|---|
| Python | API and AI runtime | Pin supported minor version |
| FastAPI | HTTP API | Pin |
| Uvicorn | ASGI server | Pin |
| Pydantic | Validation and settings | Pin compatible major version |
| pydantic-settings | Environment configuration | Pin |
| HTTPX | Async outbound HTTP | Set explicit timeout and connection limits |
| Supabase Python client | Supabase APIs when needed | Prefer direct PostgreSQL access for domain transactions where appropriate |
| SQLAlchemy | Database mapping/unit-of-work if adopted | Do not mix competing persistence patterns casually |
| Alembic | SQLAlchemy migration workflow if selected | Choose one migration source of truth |
| psycopg | PostgreSQL driver if direct SQLAlchemy/SQL access selected | Pin |
| structlog or standard logging JSON formatter | Structured logs | Choose one |
| OpenTelemetry SDK/instrumentation | Traces and metrics | Pin compatible packages |
| pytest | Unit/integration tests | Pin |
| pytest-asyncio | Async tests | Pin |
| Ruff | Lint and format | Configure in CI |
| mypy or Pyright | Static type checking | Select one primary checker |

### Database access decision
Use Supabase-managed PostgreSQL. Choose either:
1. SQLAlchemy + Alembic as the backend migration/ORM path, with a deliberate approach to Supabase-specific RLS and SQL; or
2. Versioned SQL migrations as the canonical schema source, using a thin database access layer.

Do not maintain two independent schema histories. Verify current Supabase CLI and migration guidance before selecting the workflow. RLS policies and grants must be included in reviewed migrations.

## 3. AI and orchestration dependencies

| Dependency / option | Purpose | Selection guidance |
|---|---|---|
| Provider SDKs (OpenAI, Anthropic, Google Gen AI, etc.) | Direct provider integration | Add only when adapter is implemented |
| HTTPX | Provider REST adapter | Useful for providers without stable SDK fit |
| LiteLLM (optional) | Multi-provider gateway/normalization | Evaluate feature fit, licensing, observability and lock-in before adoption |
| Instructor (optional) | Typed structured output | Use only for compatible providers/use cases |
| tiktoken (optional) | Token estimation for supported tokenizers | Estimation is not billing authority |
| sentence-transformers (optional) | Local embedding models | Only if local embedding deployment is required |
| pgvector integration | Vector storage and similarity search | Keep embedding model/version metadata |
| LlamaIndex or LangChain (optional) | Retrieval/workflow abstractions | Do not adopt both without a clear boundary; avoid framework lock-in |

The internal provider adapter interface remains the platform contract even if an external gateway library is used. Provider support is capability-specific; test streaming, tool calls, JSON/structured output, image/audio inputs and usage reporting independently.

## 4. Background processing and infrastructure

| Dependency | Purpose | Policy |
|---|---|---|
| Redis | Queue transport/cache/coordination | Dedicated isolated instance per environment |
| Celery or Dramatiq | Background task execution | Evaluate operational fit; select one |
| Docker | Reproducible packaging | Separate API and worker processes |
| Docker Compose (development) | Local isolated services | Project-specific names, networks and volumes |
| Nginx/managed ingress (deployment-dependent) | Reverse proxy/TLS routing | Choose based on hosting platform |
| OpenTelemetry Collector (optional) | Telemetry pipeline | Add when deployment needs it |

Do not run both Celery and Dramatiq for the same workload. Redis is not durable business storage.

## 5. Supabase services

- Supabase Auth: identity and session lifecycle.
- Supabase PostgreSQL: relational data and transactions.
- Supabase Storage: private object storage.
- pgvector: vector similarity search.
- Supabase CLI: local development and migration workflow, subject to current compatibility.

Use only the dedicated NEXORA AI project. Never expose secret/service-role credentials to frontend code. Verify the exact project reference before schema changes.

## 6. Testing and quality

- Frontend unit/component tests: Vitest and React Testing Library (candidate).
- Browser flows: Playwright.
- Backend: pytest, pytest-asyncio, HTTPX test client.
- Contract checks: generated OpenAPI schema and API client/schema validation.
- Security: RLS policy tests, authorization tests, dependency scanning and secret scanning.
- Load: k6 or Locust (choose one based on team skill).
- Formatting/lint: Prettier/ESLint on frontend; Ruff on Python.
- Type checks: TypeScript strict mode; mypy or Pyright for Python.

## 7. Versioning and dependency governance

1. Select compatible versions using current official release notes.
2. Pin exact direct dependencies in package manifests/requirements or lockfile strategy.
3. Commit package-lock.json, pnpm-lock.yaml, poetry.lock or uv.lock as appropriate; choose one package manager per runtime.
4. Use reproducible CI installs.
5. Review transitive dependency changes.
6. Run automated vulnerability and secret scanning.
7. Upgrade deliberately and run regression tests.
8. Document licenses for distributed dependencies.

## 8. Initial minimal dependency set

Do not install the full future platform dependency list on day one.

Frontend initial foundation: Next.js, React, TypeScript, Tailwind, selected shadcn/ui components, Supabase SSR/client, Zod, ESLint/Prettier and Playwright.

Backend initial foundation: Python, FastAPI, Uvicorn, Pydantic Settings, HTTPX, Supabase/PostgreSQL integration selected after migration decision, pytest and Ruff.

Infrastructure initial foundation: Docker, isolated Redis only when background jobs are introduced, and Supabase CLI if required by the chosen migration workflow.

AI SDKs, vector/RAG frameworks, agent frameworks, billing SDKs and integration SDKs are added in the phase that needs them.

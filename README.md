# NEXORA AI

**One platform. Multiple AI models. Unlimited possibilities.**

NEXORA AI is a planned multi-model AI SaaS platform for unified AI chat, model routing, autonomous agents, business workflows, research, document intelligence, integrations and team workspaces.

## Project status

**Current stage:** Phase 1 — Architecture and foundation  
**Implementation status:** Architecture baseline being established. Product features are not implemented yet.

## Technology direction

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend:** Python, FastAPI
- **Data:** Supabase PostgreSQL, Supabase Auth, Supabase Storage, pgvector
- **Background processing:** Redis and task workers
- **AI orchestration:** Provider adapters, model catalog, routing and agent runtime
- **Deployment:** Docker and cloud infrastructure

## Repository structure

The repository will be organized around independently understandable modules:

- `frontend/` — web application
- `backend/` — application API and business services
- `ai-engine/` — model providers, routing, agents and retrieval
- `database/` — database migrations and seeds
- `infrastructure/` — local and deployment infrastructure
- `documentation/` — product, architecture and engineering specifications
- `tests/` — cross-module tests

## Architecture documents

See [documentation/README.md](documentation/README.md) for the documentation index and Phase 1 deliverables.

## Development principles

1. Build incrementally; do not generate the entire platform in one step.
2. Keep the initial system a modular monolith with separate background workers.
3. Enforce workspace-level authorization and database Row Level Security.
4. Keep provider credentials and privileged Supabase keys server-side.
5. Pin dependencies and commit lockfiles when implementation begins.
6. Test security boundaries, especially cross-workspace access.
7. Do not commit secrets, local environment files, generated data or user uploads.

## Local development

Local setup instructions will be added after the architecture and environment standards are approved. Do not assume a local database is required: the initial plan uses the dedicated Supabase project for PostgreSQL services and an isolated Redis service for background jobs.

## Status

This repository currently contains the Phase 1 foundation and documentation only. Application modules will be implemented in later milestones.

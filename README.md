# AI Agent Platform

Unified workspace concept for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 00/01 complete, Phase 02 foundation complete, Phase 03 database foundation in progress. Not production-ready.

## Technology
Next.js App Router/React/TypeScript, pnpm/Turborepo, Supabase PostgreSQL/Auth/Storage/Realtime, platform-owned AI adapters, bounded runtime, Trigger.dev port, Tailwind, Vitest/Testing Library/Playwright.

## Phase 03 database foundation
Version-controlled local Supabase configuration and migrations; profiles, organizations, personal/organization workspaces, membership roles/status, hashed invitations, RLS policies, private workspace-files bucket, invitation acceptance RPC, pgTAP security tests and database CI. No remote Supabase project is linked or changed.

## Quick start
Node 22, pnpm 10.22.0 and Docker:
```bash
corepack enable
corepack prepare pnpm@10.22.0 --activate
pnpm install
cp .env.example .env.local
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm db:types
pnpm dev
```

Commands: `pnpm dev/build/lint/typecheck/test/format/e2e`; DB commands: `pnpm db:start/stop/reset/test/lint/types`.

Docs: [development](docs/DEVELOPMENT_SETUP.md), [Supabase setup](docs/SUPABASE_SETUP.md), [migrations](docs/DATABASE_MIGRATIONS.md), [security](docs/DATABASE_SECURITY.md), [RLS tests](docs/RLS_TESTING.md), [storage](docs/STORAGE_POLICIES.md), [environment](docs/ENVIRONMENT_VARIABLES.md), [roadmap](docs/roadmap.md).

**Verification:** Phase 02 CI passed. Phase 03 database CI is pending. No local Docker runtime; no remote database migrations, credentials, deployment or provider calls. PR #1 remains draft/unmerged.

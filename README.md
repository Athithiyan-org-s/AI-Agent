# AI Agent Platform
Unified workspace concept for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 00 complete, Phase 01 owner-approved (2026-11-28), Phase 02 foundation in progress. Not production-ready; no Supabase project/provider configured.

Stack: Next.js App Router/React/TypeScript, pnpm/Turbo, Supabase, platform-owned AI adapters, bounded runtime, Trigger.dev port, Tailwind, Vitest/Testing Library/Playwright.

Foundation: landing page, route boundaries, health/readiness, response helpers, request IDs, redacting logger, Zod contracts, Supabase browser/server/admin client separation, env template, UI components and CI.

Quick start: Node 22, pnpm 10.22.0; `corepack enable && corepack prepare pnpm@10.22.0 --activate`, `pnpm install`, copy `.env.example` to `.env.local`, then `pnpm dev`. Set public Supabase URL/key. Privileged secrets server-only.

Commands: `pnpm dev/build/lint/typecheck/test/format/e2e`.
Docs: [setup](docs/DEVELOPMENT_SETUP.md), [structure](docs/PROJECT_STRUCTURE.md), [environment](docs/ENVIRONMENT_VARIABLES.md), [roadmap](docs/roadmap.md), [progress](docs/PROGRESS.md), [architecture](docs/architecture/overview.md).

Remote authoring only: local commands weren't run; GitHub Actions is the verification environment. Lockfile not generated yet and CI installs non-frozen. No production schema, infrastructure, secrets, deployment or real AI calls. Do not merge PR #1 or push to main.
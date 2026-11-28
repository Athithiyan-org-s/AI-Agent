# AI Agent Platform

Unified workspace concept for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 00 complete, Phase 01 owner-approved (2026-11-28), Phase 02 foundation in progress. Not production-ready; no Supabase project/provider configured.

**Stack:** Next.js App Router/React/TypeScript, pnpm/Turbo, Supabase, platform-owned AI adapters, bounded runtime, Trigger.dev port, Tailwind, Vitest/Testing Library/Playwright.

**Foundation:** landing page, route boundaries, health/readiness, response helpers, request IDs, redacting logger, Zod contracts, Supabase browser/server/admin client separation, env template, UI components, unit tests and Playwright smoke setup.

## Quick start
Node 22 and pnpm 10.22.0:
```bash
corepack enable
corepack prepare pnpm@10.22.0 --activate
pnpm install
cp .env.example .env.local
pnpm dev
```
Set public Supabase URL/key. Privileged secrets are server-only.

Commands: `pnpm dev/build/lint/typecheck/test/format/e2e`.

Docs: [setup](docs/DEVELOPMENT_SETUP.md), [structure](docs/PROJECT_STRUCTURE.md), [environment](docs/ENVIRONMENT_VARIABLES.md), [roadmap](docs/roadmap.md), [progress](docs/PROGRESS.md), [architecture](docs/architecture/overview.md).

**Verification:** GitHub Actions formatting, lint, typecheck, unit tests and production build passed on latest verification commit 48770582 ([run](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46119559038)). Local commands unavailable. No pnpm lockfile is committed yet, so CI uses non-frozen install. No production schema, infrastructure, secrets, deployment or AI calls. Existing runner workflow preserved. PR #1 remains draft/unmerged; no direct main pushes.

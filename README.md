# AI Agent Platform

Unified workspace for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 03 database foundation complete. Phase 04 auth/workspace management remains **partially complete**: hosted Auth URL/redirect, confirmation SMTP, Resend and controlled invitation acceptance remain outstanding. Vercel is deferred; the platform is not production-ready.

## Stack

Next.js App Router, TypeScript, pnpm/Turborepo, Tailwind, Supabase Auth/Postgres/Storage/RLS, Vitest and Playwright.

## Phase 05 shell

Protected shell includes navigation, workspace selector, account/sign-out, breadcrumbs, theme, command palette and notifications empty state.

Application CI now starts disposable local Supabase, applies repository migrations, provisions a confirmed synthetic test user with a job-generated password, and exercises real login/server guards. No production user or auth bypass is used. New tests cover authorized workspace switching, sign-out, six responsive viewport sizes, screenshots and axe scans. Final acceptance CI results are pending; Phase 05 remains partial. See [Phase 05 report](docs/PHASE05_IMPLEMENTATION.md).

Hosted Auth/email and live invitation journeys remain Phase 04. Phase 06 is unstarted. Vercel deployment remains deferred.

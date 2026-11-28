# AI Agent Platform
Unified workspace for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phases 00–03 complete and verified; Phase 04 authentication/workspaces in progress. Not production-ready.

## Stack
Next.js App Router, TypeScript, pnpm/Turborepo, Supabase Auth/Postgres/Storage/RLS, Tailwind, Vitest, Playwright.

## Auth and workspace foundation
Email/password signup/sign-in, callback-based verification, password recovery/reset, SSR session refresh, protected app routes, profile/preferences APIs, automatic personal workspace provisioning, organization workspace RPC, membership/invitation APIs and private avatar storage policies.

Phase 03 database CI passed: migrations, lint, 40 pgTAP assertions, generated types and typecheck. Phase 04 hosted Auth/SMTP and new migration CI remain in progress. No remote Supabase project has been linked or changed.

## Quick start
Node 22, pnpm 10.22.0, Docker:
```bash
corepack enable
corepack prepare pnpm@10.22.0 --activate
pnpm install
cp .env.example .env.local
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm dev
```

Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from local Supabase. For production, configure email confirmations, password policy, SMTP and callback URLs.

Docs: DEVELOPMENT_SETUP, SUPABASE_SETUP, AUTHENTICATION, WORKSPACE_MANAGEMENT, ROLE_PERMISSIONS, INVITATIONS, DATABASE_MIGRATIONS, DATABASE_SECURITY, RLS_TESTING and roadmap.
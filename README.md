# AI Agent Platform
Unified workspace for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phases 00–03 complete and verified; Phase 04 authentication/workspace foundation implemented and CI verified, but still in progress. Not production-ready.

## Stack
Next.js App Router, TypeScript, pnpm/Turborepo, Supabase Auth/Postgres/Storage/RLS, Tailwind, Vitest, Playwright.

## Auth/workspace foundation
Email/password signup/sign-in, verification and resend, recovery/reset, SSR session refresh, protected app routes, atomic profile/personal workspace provisioning, organization RPC, profile/preferences/avatar APIs, workspace switching, team roles and invitation workflows. Resend email delivery is supported when configured.

Phase 04 CI passed: application formatting, lint, typecheck, unit tests and production build; database migration reset, lint, 44 pgTAP assertions, generated types and typecheck. Hosted Auth/SMTP integration and invitation provider credentials are not configured. No remote Supabase project has been linked or changed.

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

Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from local Supabase. Configure production email confirmation, password policy, SMTP/Resend, callback URLs, and invitation sender before deployment.

Docs: DEVELOPMENT_SETUP, SUPABASE_SETUP, AUTHENTICATION, WORKSPACE_MANAGEMENT, ROLE_PERMISSIONS, INVITATIONS, DATABASE_MIGRATIONS, DATABASE_SECURITY, RLS_TESTING and roadmap.
# AI Agent Platform
Unified workspace for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 03 hosted foundation is partially complete. Phase 04 auth/workspace application foundation is implemented but hosted migration/configuration is pending. Not production-ready.

## Stack
Next.js App Router, TypeScript, pnpm/Turborepo, Tailwind, Supabase Auth/Postgres/Storage/RLS, Vitest, Playwright.

## Supabase hosted foundation
The connected project `imcxwffahbtprubnpzur` (Seoul, PostgreSQL 17.12) was verified and initialized remotely. Applied source migrations 001, 002, 003, 005, and 006. Five core public tables have RLS enabled/forced. Private `workspace-files` bucket and policies are installed. Hosted schema types snapshot is committed.

Migration 004 is not applied because it contains Phase 04 provisioning, organization RPC, avatar storage and audit triggers. Hosted runtime tenant-isolation tests and audit foundation remain outstanding. See [Phase 03 hosted report](docs/PHASE03_HOSTED_IMPLEMENTATION.md).

## Development
Local CLI/Docker commands remain optional for developers; hosted changes were performed through authorized integrations. CI uses a disposable Supabase stack and does not deploy to the hosted project.

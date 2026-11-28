# AI Agent Platform
Unified workspace for multi-model AI, agents, workflows, knowledge and tools.

**Status:** Phase 03 hosted database foundation complete. Phase 04 authentication/workspace application foundation is in progress; hosted provisioning, invitation lifecycle, workspace settings, organization RPC security, invitation token-rotation guard, and corrective invitation-hash migrations have been applied. Hosted Auth/email E2E and CI verification remain. Not production-ready.

## Stack
Next.js App Router, TypeScript, pnpm/Turborepo, Tailwind, Supabase Auth/Postgres/Storage/RLS, Vitest, Playwright.

## Hosted database foundation
Connected project `imcxwffahbtprubnpzur` (Seoul, PostgreSQL 17.12) was verified and initialized remotely. Migrations 001,002,003,005,006,007,008 applied. Six core tables have RLS enabled and forced. Least-privilege grants, private `workspace-files` bucket, policies, audit foundation and hosted-generated types verified. Remote synthetic tenant tests passed and were rolled back.

Phase 04 migrations 004, 009 and 010 have since been applied: account/workspace provisioning, avatar storage, audit event producers, invitation resend/rejection and transactional workspace settings. Hosted Auth SMTP/email delivery and end-to-end signup/recovery remain unverified. See [Phase 03 report](docs/PHASE03_HOSTED_IMPLEMENTATION.md) for the historical Phase 03 record and Phase 04 docs.

## Development
Local CLI/Docker is optional. Remote implementation used authorized GitHub and Supabase integrations. CI validates on a disposable local Supabase environment and does not deploy to hosted.

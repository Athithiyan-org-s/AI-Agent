# Development setup

Requires Node 22, pnpm 10.22.0, and Docker for local Supabase.

```bash
corepack enable
corepack prepare pnpm@10.22.0 --activate
pnpm install
cp .env.example apps/web/.env.local
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm db:types
pnpm dev
```

Set the local Supabase URL and anon/publishable key printed by `supabase start` in `apps/web/.env.local`. Do not put service-role or provider credentials in public variables.

## Commands

Application: `pnpm dev/build/lint/typecheck/test/format/e2e`.
Database: `pnpm db:start/stop/reset/test/lint/types`.

Playwright browser install: `pnpm exec playwright install --with-deps`.

Application CI runs formatting, lint, typecheck, unit tests and build. Database CI starts an isolated Supabase stack, resets migrations, runs pgTAP, generates types and typechecks. No lockfile yet; dependency install isn't frozen. Local commands are not run in this remote GitHub authoring environment.

No paid services, production provisioning, remote project linking, or production migrations are performed.

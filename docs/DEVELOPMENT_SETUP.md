# Development setup
Requires Node 22 and pnpm 10.22.0.
```bash
corepack enable
corepack prepare pnpm@10.22.0 --activate
pnpm install
cp .env.example .env.local
pnpm dev
```
Set public Supabase URL and anon key for readiness/client use. Never place service-role/provider secrets in public variables.
Commands: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm e2e`. Playwright browser installation: `pnpm exec playwright install --with-deps`.
Application CI runs install, format, lint, typecheck, tests and build on GitHub-hosted Ubuntu. No lockfile yet, so installation is not frozen. Local commands weren't run in the remote-only implementation environment. No paid services or project provisioning.
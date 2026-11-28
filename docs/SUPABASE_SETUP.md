# Supabase local development

This repository contains a local Supabase configuration only. The existing remote project is not linked or changed.

## Install CLI
Use the official Supabase CLI installation instructions: https://supabase.com/docs/guides/cli. CI uses the official `supabase/setup-cli` action. Docker Desktop/Engine is required for local stack execution.

## Commands
From the repository root:
```bash
pnpm db:start       # starts local Supabase containers
pnpm db:stop        # stops local containers
pnpm db:reset       # resets local DB, applies migrations and seed
pnpm db:test        # runs pgTAP files
pnpm db:lint        # lints public/private local schema
pnpm db:types       # regenerate TypeScript types from local schema
```
Local Studio, API, Auth, Storage, and Realtime endpoints are printed by `supabase start`.

Copy `.env.example` to `.env.local` for web app configuration. Use the local Supabase URL and publishable/anon key printed by CLI. Do not copy service credentials into browser variables.

## No remote link
Do not run `supabase link` or `supabase db push` until a remote target and deployment authorization are explicitly approved. Phase 03 CI uses disposable local containers and no secrets.

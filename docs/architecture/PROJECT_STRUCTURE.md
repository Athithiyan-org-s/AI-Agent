# Proposed Monorepo Structure
Status: Proposed; no scaffold yet.

Use pnpm workspaces + Turborepo. Keep package count lean.

~~~text
AI-Agent/
├── apps/
│   ├── web/             # Next.js UI + BFF
│   ├── worker/          # durable task entrypoints
│   ├── mobile/          # Expo, future
│   └── desktop/         # Tauri, future
├── packages/
│   ├── config/
│   ├── contracts/       # schemas/API types
│   ├── domain/          # use cases/state machines
│   ├── auth/            # workspace authorization
│   ├── db/              # clients/types/repositories
│   ├── ui/              # web design system
│   ├── api-client/
│   ├── ai-core/         # gateway/capabilities/usage/errors
│   ├── ai-providers/
│   ├── agent-runtime/
│   ├── tool-runtime/
│   ├── execution/
│   ├── observability/
│   ├── test-utils/
│   └── shared/
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── seed.sql
│   └── tests/            # pgTAP/RLS
├── docs/
├── scripts/
├── .github/workflows/
├── .env.example
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
~~~

Dependency direction: apps compose packages; contracts/domain cannot depend on Next/Supabase/Trigger. Infrastructure implements domain ports. Web UI uses ui/contracts/api-client. Worker uses use cases/adapters. Provider adapters depend on AI core. Tool handlers separate from descriptions/permissions. Native clients use contracts/services, not web DOM.

Tasks: dev, build, lint, typecheck, test, integration, e2e, db:reset, db:test, generate:types. Cache deterministic outputs, never secrets.

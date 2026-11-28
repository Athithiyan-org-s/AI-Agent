# Technology Stack Recommendation
Status: Proposed; owner approval pending. Review date: 2026-11-28.

## Proposed stack
| Area | Choice |
|---|---|
| Web | Next.js App Router, React, TypeScript |
| API | Next.js Route Handlers/BFF for MVP; portable domain packages |
| UI | Tailwind, accessible Radix/shadcn-style primitives, owned design system |
| Validation/forms | Zod, React Hook Form |
| State | TanStack Query server state; URL/local state; Zustand only if justified |
| Backend | Supabase Postgres, Auth, private Storage, Realtime, RLS |
| Vectors | pgvector later, during Knowledge phase |
| AI transport | Vercel AI SDK/native SDKs selectively |
| Gateway | Platform-owned adapters, capabilities, routing, policy, usage |
| Agent | Custom bounded TypeScript runtime |
| Durable jobs | Trigger.dev behind an execution interface |
| Monorepo | pnpm workspaces + Turborepo |
| Desktop later | Tauri 2 |
| Mobile later | React Native + Expo |
| Tests | Vitest, Testing Library, Playwright, Supabase CLI/pgTAP, provider contracts |
| Deploy | Vercel candidate for web; separate worker; managed Supabase; portable container option |

## Frontend
Next.js App Router selected over React+Vite SPA because authenticated server operations, routing, streaming and server-side secrets are needed. Vite is simpler for a pure SPA but requires a separate API/auth/SSR architecture. Keep domain logic in packages to reduce framework coupling.

## Backend
Next.js Route Handlers for MVP. Fastify is a future standalone API option if independently scaled/runtime needs arise. NestJS adds framework overhead currently unjustified. Supabase Edge Functions are supplementary for short webhooks/edge glue, not long-running agents.

## AI and agent choices
AI SDK is optional transport/UI convenience, not capability or permission authority. Platform-owned adapters required. LiteLLM is optional—not mandatory—because it adds a Python proxy/runtime. Custom bounded runtime for MVP; LangGraph later if graph/checkpoint/interrupt complexity justifies. Trigger.dev proposed for durable TypeScript tasks; Temporal is a future alternative for replay-heavy, multi-language or enterprise workflows. Avoid multiple workflow engines in MVP.

## Monorepo and quality
pnpm + Turborepo. Apps compose packages; domain/contracts do not import Next, Supabase SDK or Trigger SDK. Tailwind tokens and accessible primitives; TanStack Query for server state. PR gates: format, lint, typecheck, unit/integration, build, migration validation, pgTAP/RLS, provider contract tests, security/secret/dependency scan and E2E smoke. Accessibility, tenant isolation, budgets and redaction are release requirements.

## Cost bands (USD, planning only; AI inference excluded)
Snapshot 2026-11-28; verify before purchase: dev $0–30/month; MVP pilot ~$25–100; small user base ~$75–400; growing ~$250–2,000+; enterprise custom/several thousand+. AI model/media/search costs can dominate. Enforce per-user/workspace budgets, atomic reservations, concurrency/token limits, rate limits, retries and circuit breakers.
Official pricing: Supabase https://supabase.com/pricing ; Vercel https://vercel.com/pricing ; Trigger.dev https://trigger.dev/pricing ; Temporal https://temporal.io/pricing

Official docs reviewed: Next https://nextjs.org/docs/app ; Supabase Auth https://supabase.com/docs/guides/auth ; RLS https://supabase.com/docs/guides/database/postgres/row-level-security ; Edge limits https://supabase.com/docs/guides/functions/limits ; pgvector https://supabase.com/docs/guides/database/extensions/pgvector ; AI SDK https://vercel.com/docs/ai-sdk ; Trigger vs Temporal https://trigger.dev/vs/temporal ; Tauri https://tauri.app/security/capabilities/ ; Expo https://docs.expo.dev/guides/new-architecture/

Approval: Next.js/TypeScript; Supabase/RLS; owned AI adapters; custom agent; Trigger.dev; pnpm/Turbo; future Tauri/Expo; MVP scope.

# Technology Evaluation

Status: Phase 01 recommendations; owner approval pending. Reviewed 2026-11-28.

Proposed: Next.js App Router/React/TypeScript; Route Handlers BFF; Supabase Postgres/Auth/private Storage/Realtime/RLS; pgvector later; platform-owned AI adapter contracts with AI SDK/native SDK selective transport; custom bounded agent runtime; Trigger.dev MVP with Temporal later candidate; Tauri 2 desktop; React Native/Expo mobile; pnpm/Turborepo; Tailwind accessible primitives; React Hook Form/Zod; TanStack Query; Vitest/Testing Library/Playwright/pgTAP; Vercel candidate plus separate worker and portable container.

Trade-offs: Next over Vite SPA for authenticated server ops/streaming/BFF. Next BFF over Fastify/Nest for fewer MVP services; domain portable. Custom adapters over SDK-only abstraction to preserve capability/access truth. LiteLLM not mandatory due Python proxy. Custom agent loop for MVP; LangGraph later if graph semantics justify. Trigger.dev for TS velocity/durable tasks; verify regions/pricing/limits and reconsider Temporal for replay/multi-language/enterprise. Tauri/Expo deferred. pnpm/Turbo simpler than Nx at current scale.

Official references: Next https://nextjs.org/docs/app ; Supabase Auth https://supabase.com/docs/guides/auth ; RLS https://supabase.com/docs/guides/database/postgres/row-level-security ; Edge limits https://supabase.com/docs/guides/functions/limits ; pgvector https://supabase.com/docs/guides/database/extensions/pgvector ; AI SDK https://vercel.com/docs/ai-sdk ; Trigger/Temporal https://trigger.dev/vs/temporal ; Tauri https://tauri.app/security/capabilities/ ; Expo https://docs.expo.dev/guides/new-architecture/ .

Pricing snapshot 2026-11-28; recheck before procurement. AI inference excluded. Stage bands in TECH_STACK_FINAL.md.

# Technology Evaluation and Recommendations

**Decision status:** Draft recommendations for Phase 01 approval. No packages installed.

## Proposed baseline
- Web: Next.js (App Router) + React + TypeScript.
- API: Next.js server routes/server actions for BFF and short operations; keep domain/service interfaces portable.
- Database/backend: Supabase PostgreSQL, Auth, Storage, Realtime, pgvector; migrations and generated types.
- AI integration: provider adapters around a stable internal contract; optional AI SDK as transport convenience, not the source of platform capability truth.
- Durable execution: evaluate Temporal Cloud/self-hosted Temporal vs Trigger.dev; avoid Supabase Edge Functions for unbounded tasks.
- Desktop: Tauri 2 for small native shell and OS access; Electron alternative where web ecosystem/compatibility is worth footprint.
- Mobile: React Native/Expo for shared React skill and cross-platform delivery; Flutter alternative for independent UI runtime.
- UI: Tailwind CSS plus accessible primitives (Radix/shadcn-style) under a platform-owned design system.
- Tests: Vitest, Playwright, Supabase CLI/local stack, policy tests; contract tests for adapters.
- Deployment: managed web host compatible with Next.js; Supabase managed dev/staging/prod; workers deployed independently; secrets managed per environment.

## Comparison
### Web
**Next.js vs Vite + React**
- Next.js: integrated routing, server rendering, server-side secrets/BFF, mature deployment path; complexity and framework coupling.
- Vite React: simpler SPA, fast dev, flexible API deployment; requires separate backend and more integration decisions.
- Recommendation: Next.js because this product needs authenticated server-side operations, streaming, and a unified web BFF. Keep business logic in modules to reduce framework lock-in.

### API runtime
**Next.js server vs standalone Fastify**
- Next server: fewer services, straightforward web/BFF, server rendering and streaming fit.
- Fastify: explicit API server, plugin ecosystem, independent scaling and cleaner long-lived server control; adds operational unit.
- Recommendation: start with Next.js BFF for user-facing short calls; create a standalone worker/API process when durable workloads or throughput require it. Avoid placing long jobs in request lifetimes.

### AI orchestration
**Custom adapter layer vs LangChain/LangGraph vs Vercel AI SDK**
- Custom: exact contracts, transparent capability and permission logic; higher implementation burden.
- LangGraph: useful graph/state-machine patterns; abstractions and framework-specific operational assumptions.
- Vercel AI SDK: strong UI streaming and model-provider convenience; provider coverage/version differences and does not replace durable execution or security policy.
- Recommendation: provider adapter contracts owned by the platform. Use a focused SDK where it reduces transport boilerplate, but keep routing, capabilities, safety, usage, retries and tools behind internal interfaces. Evaluate graph orchestration after MVP needs are concrete.

### Durable jobs
**Temporal vs Trigger.dev vs Redis/BullMQ**
- Temporal: durable workflow history, retries, timers, recovery, strong execution semantics; operational complexity/cost and learning curve.
- Trigger.dev: TypeScript-oriented developer experience and managed execution; evaluate data residency, pricing, self-hosting and limits.
- BullMQ/Redis: familiar queue, economical and flexible; application must implement durable workflow semantics, idempotency, state and recovery carefully.
- Recommendation: shortlist Trigger.dev for early TypeScript velocity and Temporal for complex long-lived agent/workflow durability. Make final choice in Phase 01 with workload proof-of-concept and cost estimate. Do not assume Redis alone solves orchestration.

### Desktop
**Tauri vs Electron**
- Tauri: smaller footprint, native Rust boundary, restrictive capability model; Rust/plugin integration adds complexity and compatibility verification.
- Electron: mature web APIs, broad ecosystem and easier reuse; heavier memory/bundle and larger security surface.
- Recommendation: Tauri 2 if secure local access and footprint are priorities; Electron if a required integration is unavailable in Tauri. Validate actual OS targets before commitment.

### Mobile
**React Native/Expo vs Flutter**
- React Native/Expo: TypeScript/React reuse, fast team onboarding, native modules available; native dependency constraints and platform divergence.
- Flutter: consistent UI and strong cross-platform rendering; Dart learning cost and less direct React/web code reuse.
- Recommendation: React Native/Expo for likely shared TypeScript contracts and team efficiency. Reuse types/services, not necessarily web components.

### UI system
**Tailwind + accessible primitives vs full component suite**
- Tailwind + primitives: flexible product design, composable, can control accessible behavior; requires ownership and maintenance.
- Full suite (e.g. MUI): broad widgets and mature patterns; visual/structural constraints, heavier customization.
- Recommendation: Tailwind plus well-tested accessible primitives and an internal design system. Avoid hand-rolling complex widgets.

### Testing
**Vitest + Playwright vs Jest + Cypress**
- Vitest: fast Vite-native unit test tooling; ecosystem alignment for TypeScript.
- Playwright: multi-browser E2E, robust modern automation.
- Jest/Cypress: mature ecosystems, but add configuration/duplication for this stack.
- Recommendation: Vitest for unit/integration, Playwright for E2E. Use Supabase local services and explicit RLS tests; mock provider APIs for deterministic coverage.

### Deployment
**Managed Next hosting vs container-first**
- Managed: simpler preview deployments, autoscaling and CDN; platform coupling/cost/region limits.
- Container-first: portable, predictable control; more operations, patching, observability and scaling responsibility.
- Recommendation: managed web deployment for MVP if region/security requirements fit; deploy durable worker separately as container/service. Keep Supabase environments separated and never use production data in dev.

## Draft ADRs (approval required)
1. **ADR-001 Web framework:** Next.js + TypeScript; BFF/server operations, portable domain modules.
2. **ADR-002 Backend:** Supabase as mandatory primary backend; Postgres/Auth/RLS/Storage/Realtime/pgvector.
3. **ADR-003 Provider gateway:** platform-owned capability-aware adapters; SDKs are implementation details.
4. **ADR-004 Durable execution:** choose Trigger.dev vs Temporal after a spike; no long-running request-bound tasks.
5. **ADR-005 Desktop:** Tauri 2 preferred pending OS capability proof.
6. **ADR-006 Mobile:** React Native/Expo preferred pending feature and native integration proof.
7. **ADR-007 UI/testing:** Tailwind + accessible primitives; Vitest/Playwright + local Supabase policy tests.
8. **ADR-008 Deployment:** managed web + independent worker; staging/production separation and secrets management.

No ADR is finalized until owner review, current-version compatibility checks, operational cost assumptions, and a small proof-of-concept are recorded.

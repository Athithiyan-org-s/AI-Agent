# Phase 01 Report
Date: 2026-11-28. Status: design complete; owner approval pending.

## Recommendations
1. Next.js App Router + React + TypeScript.
2. Next.js Route Handlers/BFF; no standalone API initially.
3. Supabase Postgres/Auth/private Storage/Realtime/RLS; pgvector later.
4. Platform-owned provider contracts; AI SDK/native SDK selective transport.
5. Custom bounded agent runtime; LangGraph future candidate.
6. Trigger.dev proposed MVP worker; Temporal alternative later.
7. Tauri 2 desktop and React Native/Expo mobile, deferred.
8. pnpm + Turborepo.
9. Vitest, Testing Library, Playwright, Supabase CLI/pgTAP and adapter contracts.
10. Vercel candidate, separate worker, managed Supabase environments, portable container option.
11. MVP auth/workspace, connections, model catalog, streaming chat, 2–4 model compare, bounded agent, read-only tools, approvals, usage/budgets, accessible UI.

Security gates: RLS and app authorization; encrypted credentials; custom endpoint SSRF/egress; agent limits/cancellation; independent tool policy; exact-action approvals; scoped workers/idempotency; redacted logs; isolated parsing/code execution deferred.

Cost snapshot 2026-11-28. Platform-only planning: dev $0–30, pilot $25–100, small base $75–400, growing $250–2,000+, enterprise custom. AI inference excluded. Estimates, not quotes; verify official prices.

Files: stack/system/provider/agent/worker/client/deployment/project-structure docs, ADR-001–006 and this report; technology evaluation, roadmap and progress updated. No application code, packages, migrations or infrastructure.

Remote verification: branch exists; PR #1 open/draft/unmerged. Existing runner workflow preserved. Local checkout/tests/runtime cannot be verified with remote-only access.

Owner approval is required before Phase 02.

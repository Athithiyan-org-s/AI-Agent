# Approved Technology Stack

Status: Accepted; owner approval recorded 2026-11-28.

| Area             | Decision                                                  |
| ---------------- | --------------------------------------------------------- |
| Web              | Next.js App Router + React + TypeScript                   |
| API              | Next Route Handlers/BFF                                   |
| UI               | Tailwind + accessible Radix/shadcn-style owned primitives |
| Validation/forms | Zod + React Hook Form                                     |
| Server state     | TanStack Query                                            |
| Backend          | Supabase Postgres/Auth/Storage/Realtime/RLS               |
| Vector           | pgvector later                                            |
| AI transport     | Vercel AI SDK/native SDK selectively                      |
| AI gateway       | Platform-owned adapters/capabilities/policy/usage         |
| Agent            | Custom bounded TypeScript runtime                         |
| Worker           | Trigger.dev behind app interface                          |
| Monorepo         | pnpm workspaces + Turborepo                               |
| Desktop          | Tauri 2 future                                            |
| Mobile           | React Native + Expo future                                |
| Tests            | Vitest, Testing Library, Playwright, Supabase CLI/pgTAP   |
| Deployment       | Vercel candidate + separate worker; portable option       |

MVP uses Next Route Handlers; domain code stays portable. Edge Functions are short tasks only. AI SDK is transport, not policy. LiteLLM optional; custom bounded runtime selected, LangGraph reconsider later. Trigger.dev behind an execution port; Temporal future option. Approved 2026-11-28. Phase 02 scaffold reflects the web/workspace/contracts/UI and Supabase client boundaries.

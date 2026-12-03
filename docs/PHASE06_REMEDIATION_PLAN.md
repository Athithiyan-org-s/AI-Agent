# Phase 06 remediation register

**Workstream owner:** [Issue #5](https://github.com/Athithiyan-org-s/AI-Agent/issues/5)  
**Provider dependency:** [Issue #2](https://github.com/Athithiyan-org-s/AI-Agent/issues/2)  
**CI dependency:** [Issue #3](https://github.com/Athithiyan-org-s/AI-Agent/issues/3) and [PR #25](https://github.com/Athithiyan-org-s/AI-Agent/pull/25)  
**Status:** In progress; not accepted.

## Priority 0 — blockers

| Finding | Evidence | Remediation | Acceptance evidence still required |
|---|---|---|---|
| Migration corruption | `supabase/migrations/20261203000100_agent_runtime_foundation.sql` had duplicate trailing SQL and invalid function delimiters | Rebuilt as one canonical set of tables, triggers, grants and RLS policies | Clean migration replay, DB lint and pgTAP |
| Incomplete database types | `packages/db/src/database.types.ts` omitted run/event tables | Added both table types and foreign-key relationships | Regenerate using Supabase CLI; compare and typecheck |
| No run API | No authenticated run API existed | Added create/list, detail, cancellation and event replay endpoints | API integration and RLS tests against local Supabase |
| Provider bypass | `supabase/functions/deepseek-chat/index.ts` directly called a provider after Vault lookup | Authenticated fail-closed 503; no Vault read or provider request; disabled chat surface | Edge Function test proving no upstream fetch; gateway tests when Issue #2 is ready |

## Priority 1 — remaining runtime work

| Requirement | Current status | Required work |
|---|---|---|
| Agent definition | Typed contracts, memory-scope persistence and create/list API; budget and allowlist metadata exist | Add versioning, update/delete and provider registry reference validation |
| Durable runs | Tables and authenticated APIs exist | Worker lease, heartbeat, queue claiming and recovery |
| Lifecycle | Queued/running/awaiting_approval/terminal states and DB trigger exist | Worker-driven transitions, approval/resume endpoint and race tests |
| Budgets | Step/time/output values are bounded in schema | Enforce actual deadline, steps, tokens, concurrency and workspace/user quotas during execution |
| Tenant isolation | Server Supabase client and workspace RLS | Cross-tenant API/event tests for all routes |
| Provider abstraction | Blocked on Issue #2 | Evidence-backed free-only adapters, routing, quota reservation and paid/trial/unknown negative tests |
| Context | Not implemented | Authorized conversation/run context assembly and context-window tests |
| Streaming | Event schema/table and ordered replay API exist | Worker append protocol, atomic sequence allocation, live SSE delivery and reconnect tests |
| Retry/idempotency | Database unique key and API replay/conflict handling exist | Worker retry/backoff, retry budget, lease expiry and duplicate-delivery tests |
| UI | Existing DeepSeek-specific surface is disabled pending verification | Replace with runtime-backed chat when worker and gateway are operational |
| Structured output | No execution output validator | Versioned output schemas and invalid-output handling |
| Usage/telemetry | Not implemented | Token/latency/provider usage, error metrics, audit and prompt/secret redaction |

## Priority 2 — governance and operational work

- Reconcile `docs/roadmap.md` (Phase 06 Provider engine / Phase 10 Agent Studio) with `docs/ROADMAP.md` and Issues #5/#11 (Phase 06 Agent Runtime). Do not silently rename phases.
- The roadmap's tool/approval wording overlaps Phase 09. Issue #5 explicitly defers external tool execution to Phase 09; preserve that ownership and request owner approval for any scope change.
- PR #25 owns Develop workflow triggers. Until merged, this PR does not reliably receive Application CI/Database CI checks for a Develop target.
- Complete API, worker, migration, RLS, cancellation, retry, timeout and provider policy tests before accepting Phase 06.

## File-level implementation evidence

- `supabase/migrations/20261203000100_agent_runtime_foundation.sql`: migration normalized to three table definitions, two valid PL/pgSQL bodies and one policy set.
- `packages/db/src/database.types.ts`: run/event table types and relationships added; agent memory-scope field typed.
- `apps/web/src/app/api/agent-runs/route.ts`: authenticated create/list, schema validation, idempotent replay and conflict handling.
- `apps/web/src/app/api/agent-runs/route.test.ts`: authentication, validation, workspace list, creation and idempotent replay cases.
- `apps/web/src/app/api/agent-runs/[runId]/route.ts`: run retrieval and creator-only cancellation; lifecycle uses `awaiting_approval`.
- `apps/web/src/app/api/agent-runs/[runId]/events/route.ts`: ordered event replay with a sequence cursor.
- `supabase/functions/deepseek-chat/index.ts`: authenticated fail-closed provider gate; no provider call.
- `apps/web/src/app/app/chat/chat-client.tsx`: honest disabled provider state.
- `docs/integrations/deepseek.md`: updated provider safety instructions.

## Additional contract alignment

- Agent configuration persists a bounded `memory_scope` value (`conversation` or `run`). This is context scoping metadata, not a persistent memory implementation.
- Lifecycle status/event naming is standardized to `awaiting_approval`.

## Actual test and CI status

No test command has been executed in this GitHub-only session. The connector can edit repository content but this session has no checked-out source tree, package installation, Supabase CLI or PostgreSQL service.

- Migration replay: **not run**
- pgTAP: **not run**
- Type generation: **not run**
- Formatting/lint/typecheck: **not run**
- Unit/API tests: **not run**
- Production build: **not run**
- Edge Function test/live inference: **not run**
- Final-head Application CI / Database CI: **not run**

Do not mark Phase 06 complete until these checks pass on the final PR head and the worker/provider requirements are implemented.

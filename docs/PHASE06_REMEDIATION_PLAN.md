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


## Evidence-based blocker register — PR #27 pre-register baseline `2ba2dbdde358284d43e477906ef591ed2e690068` (register committed at `bf313ccc663187778cc494c7d8ca8188e8c94bde`)

This register separates confirmed source/repository facts from execution results that are unavailable. “Unverified” is not a pass and is not described as a confirmed runtime failure.

| ID | Severity | Description and evidence | Root cause | Required correction | Responsible area | Verification procedure | Status |
|---|---|---|---|---|---|---|---|
| P06-001 | Critical | **Confirmed gap:** no worker claim/lease/heartbeat/recovery implementation is present in the reviewed PR file set; Issue #5 requires durable execution. The migration has a queue index but no worker protocol. | PR currently provides persistence and HTTP enqueue/read APIs only. | Implement a durable worker with atomic claim, lease expiry, heartbeat, crash recovery and safe duplicate delivery. | Runtime worker / database | Concurrent claim test; worker crash/lease-expiry recovery test; duplicate-delivery/idempotency integration tests. | Open — not implemented |
| P06-002 | Critical | **Confirmed gap:** `max_steps`, `timeout_ms`, and `max_output_tokens` are bounded metadata in the migration/contracts; no worker exists to enforce them. | Configuration validation is implemented without execution enforcement. | Enforce wall-clock deadline, iteration/step ceiling, output/token ceiling, concurrency and per-user/workspace quotas atomically. | Runtime scheduler / quota service | Boundary and over-limit tests, concurrent quota reservation tests, timeout and cancellation integration tests. | Open — not implemented |
| P06-003 | Critical | **Confirmed dependency:** DeepSeek Edge Function returns `FREE_PROVIDER_NOT_VERIFIED` (503) after auth; it does not call upstream. Issue #2 requires strict-free evidence and negative tests for paid/trial/unknown/expired models. | No verified free-only provider registry/router and quota enforcement evidence available. | Complete Issue #2 provider gateway with evidence timestamps, strict free-only eligibility, no paid fallback and exhausted-quota handling. Keep this function fail-closed until verified. | Provider gateway (Issue #2) | Provider adapter contract tests; paid/trial/unknown/expired negative tests; credential/log redaction tests; approved free-route integration test. | Blocked by Issue #2; safely fail-closed |
| P06-004 | High | **Confirmed gap:** current APIs accept run input and expose records/events; no authorized conversation-context assembly or context-window management is present in the reviewed implementation. | Runtime execution/context pipeline is not implemented. | Add scoped, authorized context assembly and history selection without implementing Phase 08 long-term memory. | Runtime context layer | Workspace isolation, truncation/context-window, deleted/unauthorized conversation tests. | Open — not implemented |
| P06-005 | High | **Confirmed gap:** event endpoint supports ordered cursor replay, but there is no worker append protocol, atomic sequence allocator or live SSE/reconnect path. | Event storage and replay exist without a producer/stream transport. | Add atomic event append/correlation and authenticated live delivery/reconnect with bounded replay. | Runtime events/API | Concurrent sequence allocation, ordering, correlation, reconnect-gap and tenant-isolation tests. | Open — partial replay only |
| P06-006 | High | **Confirmed gap:** run creation has idempotency replay/conflict handling and user cancellation; no worker retry/backoff, execution timeout, approval/resume, or cancellation-race behavior is implemented. | API lifecycle scaffolding exists without worker state orchestration. | Implement bounded retry/backoff, timeout, approval/resume state transitions and race-safe cancellation. | Runtime scheduler/API | Retry exhaustion, duplicate execution, timeout, approval/resume and cancel-vs-complete race tests. | Open — partial API behavior |
| P06-007 | High | **Unverified:** API unit test sources exist, but no current-head API/integration/cross-tenant security test execution evidence is available. | GitHub-only session has no checked-out runtime or Supabase test service; latest workflows do not run the app/database suites on this PR. | Execute and extend API/RLS integration tests for owner/member/non-member boundaries, event visibility, cancellation and creator authorization. | API / database security | Run Vitest API suites and Supabase RLS/pgTAP suite on final head; retain logs/artifacts. | Unverified — no current-head execution evidence |
| P06-008 | High | **Unverified:** migration and pgTAP source are present, but current-head migration replay, DB lint, pgTAP and generated-type comparison have not been demonstrated. | Earlier database CI failed on an older commit; repaired migration has not been verified on the current head. | Replay all migrations from clean state, lint schemas, run pgTAP, regenerate DB types and compare. | Supabase database | Database CI on final head with clean reset, lint, pgTAP and generated-type diff check. | Unverified — do not infer pass |
| P06-009 | High | **Confirmed CI routing gap:** `.github/workflows/application-ci.yml` and `.github/workflows/database-ci.yml` PR filters list `main` and `feat/ai-platform-foundation`, not `Develop`; push filters omit the Phase 06 feature branch. | Workflow branch filters predate this PR's base/feature branch usage. | Merge/complete the shared Develop trigger correction owned by PR #25; do not duplicate it here. Then run both workflows against this PR head. | Shared CI / PR #25 | Verify PR #25 lands; inspect workflow filters; confirm Application CI and Database CI run against exact final PR SHA. | Blocked by separate PR #25 |
| P06-010 | High | **Unverified:** current-head workflow query returned only Self-Hosted Runner Verification run 47157471460, completed success. Combined commit status endpoint returned no statuses. | App/database workflows are not triggered for this base/branch by current filters. | Obtain final-head Application CI and Database CI results; remediate all failures without skipping gates. | CI / test infrastructure | Fetch workflow runs/jobs for final head; require success for all required jobs. | Unverified — runner-only success |
| P06-011 | High | **Confirmed UI gap:** DeepSeek chat surface is disabled and no Phase 06 runtime-backed UI is implemented. | No worker and verified provider gateway to back a truthful interactive experience. | Build runtime-backed chat/agent run UI only after backend execution and provider contract are operational; preserve honest disabled state until then. | Web frontend | Playwright authenticated run journey, six viewport checks and accessibility scan. | Open — not implemented |
| P06-012 | High | **Confirmed governance conflict:** `docs/roadmap.md` labels Phase 06 Provider engine and Phase 10 Agent Studio; `docs/ROADMAP.md` and Issue #5/#11 assign Phase 06 to Provider gateway and Phase 10 to Agent runtime. | Two conflicting roadmap documents and issue ownership. | Obtain project-owner decision, update one canonical roadmap and reconcile the other without silently renumbering work. | Project owner / roadmap | Owner approval recorded in issue/PR; both roadmap documents and issue traceability agree. | Blocked — owner decision required |
| P06-013 | High | **Unverified compatibility:** prior-phase test files were edited in this PR and no full regression/build evidence on the final head is present. | Earlier formatting parser failures prompted source repairs; repaired tests were not rerun. | Run format, lint, typecheck, all unit tests, production build and prior-phase regression/E2E suites. | Application / regression | Current-head CI logs and E2E artifacts; compare changed files against Phases 01–05 ownership. | Unverified — no current-head results |
| P06-014 | Medium | **Access limitation:** branch-protection endpoint returned HTTP 403 “Resource not accessible by integration”; required status-check/ruleset policy cannot be independently read through this connection. | Linked GitHub integration lacks administration permission for branch-protection API. | Repository owner should inspect Settings → Branches / Rulesets and provide required-check configuration or grant read access. | Repository administration | Capture active protection/ruleset settings and required check names. | Unverified — permission-limited, not assumed absent |

### Live review metadata snapshot

- PR #27 is open, draft, targets `Develop`, and is not merged. The blocker-register commit is `bf313ccc663187778cc494c7d8ca8188e8c94bde`.
- GitHub returned zero submitted PR reviews and zero inline review threads. No formal requested-change review or unresolved inline thread was returned. This does **not** remove the acceptance criteria in Issue #5.
- Current-head PR-triggered workflow query returned Self-Hosted Runner Verification run `47157471460` only; it completed successfully. It is infrastructure verification, not application/database validation.
- Combined commit status query returned an empty status list. Required branch-protection checks could not be inspected because the branch-protection API returned 403.
- Historical failures remain historical: Application CI `47147823890` failed at formatting on an older head; Database CI `47147823902` failed migration replay on an older head. Neither result is represented as a current-head result.

### Remediation boundary

This commit records the live evidence and acceptance blockers; it does not claim the runtime worker, provider gateway, context pipeline, live streaming, or current-head test suite has been implemented. Those require code and executable verification, not documentation-only closure. PR #27 remains draft and Phase 06 remains IN PROGRESS — NOT ACCEPTED.

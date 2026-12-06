# Checkpoint 02: provider discovery candidate (unpublished)

Baseline: a6f6b92c82db0848b076bbb9c155d9ea621e965f. Develop observed at bc8cdab35b89ed425254f18fb63773ac3edaf5e3. PR #49 remains draft. The merge of #47 is an ancestor. Develop has 39 independent commits and the migration branch has nine since their common ancestor; reconcile before integration.

## Compatibility matrix

| Responsibility | Published owner | Candidate / next gate |
| --- | --- | --- |
| Groq direct catalog | Python opt-in, TS fallback | Preserve; consolidate defensive transport later |
| OpenRouter public catalog | TS catalog.ts | Local Python candidate; cache, bridge and shared fixture parity pending |
| Gemini direct catalog | TS direct-catalog.ts | Local Python candidate; private operator route and bridge pending |
| Registry read and refresh | TS registry.ts, existing SQL RPCs | Preserve scoped privilege boundary; Python migration pending |
| Inference policy | TS policy.ts denies all | Preserve denial; durable authorization pending |
| SSE decoder | TS stream.ts | Offline Python port pending |
| Workspace detail, settings, memberships, invitations | TS and SQL | Preserve existing SQL invariants; migrate incrementally |
| Browser authentication and rendering | Next.js | Remain TypeScript |

Candidate adapters are not connected to FastAPI routes or Next.js. No real provider calls. The candidate intentionally rejects duplicate JSON keys, nonfinite constants, unsafe token counts, ambiguous expiry and cumulative Gemini payloads over 8 MiB. It uses Python lexical ordering rather than JS locale ordering; verify bridge ordering and shared contract fixtures before cutover. Official provider protocol verification remains a gate. No new database schema, configuration, dependencies or inference authorization. Rollback for this candidate is simply not applying the additive files.

## Verification

52 focused tests passed using Python 3.13.5, pytest 9.0.2, HTTPX 0.28.1 and Pydantic 2.13.5. Compilation passed. This is not the repository's pinned environment. Global pip check reports an unrelated moviepy/Pillow conflict. Direct git clone failed DNS resolution; no full checkout, Ruff, pnpm or Docker is available. Full local and hosted candidate verification has not occurred. Do not publish as verified.

Existing baseline hosted runs: [Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47601908922), [Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47601908921), [Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47601908985), [Runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47601908923). All passed. PR description updated to reflect this existing evidence only.

## PR #27 reconciliation (metadata-level)

Preserve typed agent/run/event contracts, tenant-scoped durable records and lifecycle constraints subject to source review and migration replay. Do not import the legacy direct inference route. Worker claiming, leases, budgets, recovery, approval/resume, atomic event append and cancellation races remain open. PR #27 untouched. Phase 04 hosted email/auth and Phase 05 acceptance remain open. No phase completion claimed.

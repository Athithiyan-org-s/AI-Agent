# Python-first migration execution ledger

Checkpoint: 2026-12-06. Central PR #49 must stay open and draft. Develop remains e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd. Accepted migration baseline: bf0b83545083340b83a2ab034de5d299767ee3b8, tree c3a12d51a38e1e91eaefb184c1eb232195451103. No production cutover, hosted database changes, live provider inference, external actions or production workers authorized.

| Task | Dependencies | Status at checkpoint | Existing implementation / branch / PR | Next acceptance action |
| --- | --- | --- | --- | --- |
| M01 Organization activity | #63, #69 | Testing required for reconciliation | feat/polyglot-organization-activity, #66; prior head 75a7b81b3cc73ec69bd13dc36019b7c1dce37948 | Reconcile both parent histories, run four exact-head workflows, inspect mandatory steps and integrate only after success. Keep switch default-off. |
| M02 Scoped usage | M01, quota lifecycle | Published; incomplete acceptance | feat/polyglot-scoped-usage, #71, 16a1289236d1647192f87282d7c975e3a86fed73 | Retrieve generated migration/types artifacts, remove temporary staging, wire authorized BFF/UI, reconcile with M01 and verify. |
| M03 Durable provider health | #69; M01/M02 integration | Repair required | feat/phase06-durable-provider-health, #70, 257e49c6af3f58bd942e5a9188a1b1728b0522ed | Restore Docker allowlist for provider retry/routing/health/store; disposable SQL verification and exact migration recovery; preserve original branch and reconcile on migration-owned candidate. |
| M04 Model Hub | M01-M03 | Pending | apps/core-api/model_hub.py; inspect #50 | Private routes, authorized catalog boundary, frontend, contract/HTTP/browser verification. |
| M05 Chat and comparison | M02-M04 | Pending | Inspect #27 and existing gateway, streams, quota, policies | Durable tenant-safe conversation records, deterministic offline streaming and comparison, lifecycle and cancellation, UI. |
| M06 Agent runtime | M05 | Pending | Inspect #27; reuse gateway and chat | Bounded plans/execution, durable checkpoints, Agent Studio. |
| M07 Tools and approvals | M06 | Pending | Reuse runtime | Versioned schemas, exact-action approval binding, atomic consumption, controlled test tools. |
| M08 Workers/recovery | M05-M07 | Pending | Reuse quota and health | Atomic claims, leases/fencing, cancellation, conservative recovery, disposable concurrency tests. |
| M09 Knowledge/memory | M05-M08 | Pending | PostgreSQL/pgvector, existing chat/agent context | Scoped ingestion, deterministic embeddings, retrieval, provenance, retention, access controls. |
| M10 Multi-agent/workflows | M06-M09 | Pending | Reuse agent and worker runtime | Bounded delegation, shared budgets, validated DAGs, approval/recovery, application integration. |
| M11 Final acceptance | M01-M10 | Pending | PR #49; existing migration docs | Full security, performance, regression, exact-head verification, rollback, owner review. |

## Evidence

- M01 prior head: Python [47626285724](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285724), Application [47626285662](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285662), Database [47626285659](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285659), Runner [47626285739](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285739) report success. Application mandatory authenticated browser, bridge and provider HTTP steps report success. Both branch histories diverge from 1f4337719421e2a47296b8d30f18aca1ff175544. Only Dockerfile and .dockerignore overlap. Preserve exact other #66 blobs and all #69 files. The combined candidate requires fresh CI.
- M02 prior head: Python [47628132912](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132912), Application [47628132831](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132831), Database [47628132855](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132855), Runner [47628132851](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132851) report success. Database generated scoped usage artifact ID 15978706994 and generated types artifact ID 15978826303; staged migration is not permanent and UI remains outstanding.
- M03 Python [47626472731](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472731) failed Docker COPY because provider_health.py was excluded from build context. The current allowlist also omits provider_retry.py, provider_routing.py and provider_health_store.py. Python unit, Ruff, compile and audit steps passed; Runner [47626472836](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472836) passed.

## Resume

Read PR #66 current head and exact workflow runs; inspect individual mandatory job steps. The reconciliation candidate is not integrated until all four fresh exact-head workflows pass. Verify its tree against both parent histories and only advance the integration branch by a reviewed non-forced fast-forward. In parallel, recover M02 artifacts and prepare M03 packaging repair on a migration-owned branch. Do not claim local tests ran in this checkpoint. Do not count historical workflow success as acceptance of a new commit. No production readiness claims.

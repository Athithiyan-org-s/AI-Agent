# Python-first migration execution ledger

Checkpoint: 2026-12-06. Central PR #49 must stay open and draft. Develop remains e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd. Accepted migration baseline: bf0b83545083340b83a2ab034de5d299767ee3b8, tree c3a12d51a38e1e91eaefb184c1eb232195451103. No production cutover, hosted database changes, live provider inference, external actions or production workers authorized.

## Workstreams

### M01 Organization activity

- Dependencies: #63, #69.
- Status: Repair required.
- Candidate: Combined head 61cac881dafba509ae46509276e6eb01dc84ea63, tree 46bf2a4c3f3d93fff3e935013b9bc229e0e05f44; #66.
- Next action: Fix ledger formatting; fresh all-four exact-head verification. Python and hosted runner passed; Application format check failed, database pending at this checkpoint..

### M02 Scoped usage

- Dependencies: M01, quota lifecycle.
- Status: Published; application incomplete.
- Candidate: feat/polyglot-scoped-usage, #71, 27764d5c7c062612c41ffbb60a42264b5e14406b; tree 00c5ff291891f5aee1b16cdc255cbf4e2660907e.
- Next action: Permanent exact generated SQL committed, staging retired and type blob matched. Prior 183 pgTAP assertions passed. New CI underway; BFF/UI, usage HTTP journey and reconciliation outstanding..

### M03 Durable provider health

- Dependencies: #69; M01/M02 integration.
- Status: Testing.
- Candidate: Reuse #73 feat/polyglot-durable-provider-health, d834a365cda70f89be7b1abf35a7cd9fb33eacc4; original #70 preserved; related #72.
- Next action: Existing #73 includes permanent migration and packaging. Verify Application CI, exact blob reuse, routing and conflicts; reconcile with #66 and #71. Do not duplicate..

### M04 Model Hub

- Dependencies: M01-M03.
- Status: Published; acceptance audit required.
- Candidate: Existing #77, 987a71713356e6fa36e19e0dbb7a1ee0a6bc7002; reuse #50.
- Next action: All four workflows report success for current candidate. Inspect actual route, data boundary, shared fixtures and browser coverage before integration..

### M05 Chat and comparison

- Dependencies: M02-M04.
- Status: Published partial.
- Candidate: Existing #76 bda5aaa750b66099d813a5587110c72d2d4cdc3b comparison domain slice, #27 chat history.
- Next action: Four workflows report success for comparison domain. Durable chat, persistence, actual API/UI and browser journey remain..

### M06 Agent runtime

- Dependencies: M05.
- Status: Published partial.
- Candidate: Existing #74 981bfbf70c5d947cdf98b52ad50119072f8f6bec plan validation, #27.
- Next action: Four workflows report success for plan validation. Runtime persistence, bounded execution, cancellation and Studio remain..

### M07 Tools and approvals

- Dependencies: M06.
- Status: Pending.
- Candidate: Reuse runtime.
- Next action: Versioned schemas, exact-action approval binding, atomic consumption, controlled test tools..

### M08 Workers/recovery

- Dependencies: M05-M07.
- Status: Pending.
- Candidate: Reuse quota and health.
- Next action: Atomic claims, leases/fencing, cancellation, conservative recovery, disposable concurrency tests..

### M09 Knowledge/memory

- Dependencies: M05-M08.
- Status: Repair required.
- Candidate: Existing #75 a975a9010c405296117724c0e5cd9f08dfd82061; ingestion, knowledge SQL and tests.
- Next action: Database CI fails on ambiguous terms column in knowledge test path; diagnose and repair, retain all assertions. Chat/agent integration outstanding..

### M10 Multi-agent/workflows

- Dependencies: M06-M09.
- Status: Pending.
- Candidate: Reuse agent and worker runtime.
- Next action: Bounded delegation, shared budgets, validated DAGs, approval/recovery, application integration..

### M11 Final acceptance

- Dependencies: M01-M10.
- Status: Pending.
- Candidate: PR #49; existing migration docs.
- Next action: Full security, performance, regression, exact-head verification, rollback, owner review..

## Evidence

- M01 prior head: Python [47626285724](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285724), Application [47626285662](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285662), Database [47626285659](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285659), Runner [47626285739](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285739) report success. Application mandatory authenticated browser, bridge and provider HTTP steps report success. Both branch histories diverge from 1f4337719421e2a47296b8d30f18aca1ff175544. Only Dockerfile and .dockerignore overlap. Preserve exact other #66 blobs and all #69 files. The combined candidate requires fresh CI.
- M02 prior head: Python [47628132912](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132912), Application [47628132831](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132831), Database [47628132855](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132855), Runner [47628132851](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132851) report success. Database generated scoped usage artifact ID 15978706994 and generated types artifact ID 15978826303; staged migration is not permanent and UI remains outstanding.
- M03 Python [47626472731](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472731) failed Docker COPY because provider_health.py was excluded from build context. The current allowlist also omits provider_retry.py, provider_routing.py and provider_health_store.py. Python unit, Ruff, compile and audit steps passed; Runner [47626472836](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472836) passed.

## Resume

Read PR #66 current head and exact workflow runs; inspect individual mandatory job steps. The reconciliation candidate is not integrated until all four fresh exact-head workflows pass. Verify its tree against both parent histories and only advance the integration branch by a reviewed non-forced fast-forward. In parallel, finish M02 application integration, inspect existing M03 and M04 candidates, and repair the M09 SQL ambiguity. Preserve all independently published branches. Do not claim local tests ran in this checkpoint. Do not count historical workflow success as acceptance of a new commit. No production readiness claims.

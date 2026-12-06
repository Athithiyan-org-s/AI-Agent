# Python-first migration execution ledger

Checkpoint: 2026-12-06. Central PR #49 must stay open and draft. Develop remains e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd. Accepted migration head: 41589498d9108c9db9e6b03cf1831e3dbe6e8f28, tree 3ad82aa83d6507e4b762cd5372dee998ce1d5972. No production cutover, hosted database changes, live provider inference, external actions or production workers authorized.

## Workstreams

### M01 Organization activity

- Status: Integrated, PR #66 merged by non-forced fast-forward.
- Accepted head: 4c460ba2ccb78d557733c30e8758f32e849ce19e.
- Tree: 919b6d97371f7771ff4aae59341b86d76f54e340.
- Verified Python [47630717626](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47630717626), Application [47630717702](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47630717702), Database [47630717628](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47630717628), Runner [47630717646](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47630717646).
- Actual results: 573 Python, 284 ordinary web, 16 dedicated provider HTTP, 26 ordinary browser, 10 bridge browser, 153 pgTAP. All mandatory steps passed. Keep production switch default-off.

### M02 Scoped usage

- Status: Integrated, PR #71 merged by verified non-forced fast-forward.
- Current candidate: 64b517b175b626b03c1826a73f8141f9618048fe. Prior combined database run 47632334342 passed all 183 pgTAP assertions, Auth/RLS, quota lifecycle and generated parity. Formatting recovered from pinned CI; corrected separately rendered settlement/cost labels after ARM64 unit failure. Fresh runs: Python 47632973266, Application 47632973283, Database 47632973274, Runner 47632973256.
- Branch: feat/polyglot-scoped-usage, PR #71. Parent 27764d5c7c062612c41ffbb60a42264b5e14406b passed four workflows; 183 pgTAP assertions verified in 47629187156.
- Preserve both accepted #66 and #71 histories. Reuse exact migration and generated database-type blobs; add caller-token BFF, strict shared contract, dashboard card, mock-route and browser assertions, disposable usage API checks.
- Accepted evidence: all four workflows 47632973266, 47632973283, 47632973274, 47632973256 passed. 600 Python tests, 296 web unit tests plus 16 dedicated provider HTTP, 26 ordinary and 10 bridge browser tests, 183 pgTAP. Default-off flags retained.

### M03 Durable provider health

- Dependencies: #69; M01/M02 integration.
- Status: Integrated via #79; all four exact-head gates passed. Python 714, web 309 + 16 provider HTTP, browser 36, pgTAP 279. Runs 47633704759, 47633704738, 47633704725, 47633704739. Independent #72 newer Gemini work at 8420781c2319d8e505a26d5b534a86d639807c7f preserved for review; not part of accepted exact head.
- Candidate: Reuse #73 feat/polyglot-durable-provider-health, d834a365cda70f89be7b1abf35a7cd9fb33eacc4; original #70 preserved; related #72.
- Next action: Existing #73 includes permanent migration and packaging. Verify Application CI, exact blob reuse, routing and conflicts; reconcile with #66 and #71. Do not duplicate.

### M04 Model Hub

- Dependencies: M01-M03.
- Status: Implemented full vertical Model Hub candidate on #77; verification pending. Caller JWT bridge and private Python list/detail, scoped metadata RPC, shared fixtures/contracts, search, provider/capability filters, pagination, details UI, Auth/RLS tests, actual loopback and browser tests added. Temporary generation only on candidate; retire it and commit generated migration/types/OpenAPI/format before acceptance.
- Candidate: Existing #77, 987a71713356e6fa36e19e0dbb7a1ee0a6bc7002; reuse #50.
- Next action: Permanent CLI-generated migration and combined generated types committed; pinned OpenAPI generated data and formatting recovered. Fresh CI required. Removed temporary formatting recovery and normalized acceptance matrix table after formatting-only failure in 47635235209. Never enable execution.

### M05 Chat and comparison

- Dependencies: M02-M04.
- Status: Published partial.
- Candidate: Existing #76 bda5aaa750b66099d813a5587110c72d2d4cdc3b comparison domain slice, #27 chat history.
- Next action: Four workflows report success for comparison domain. Durable chat, persistence, actual API/UI and browser journey remain.

### M06 Agent runtime

- Dependencies: M05.
- Status: Published partial.
- Candidate: Existing #74 981bfbf70c5d947cdf98b52ad50119072f8f6bec plan validation, #27.
- Next action: Four workflows report success for plan validation. Runtime persistence, bounded execution, cancellation and Studio remain.

### M07 Tools and approvals

- Dependencies: M06.
- Status: Pending.
- Candidate: Reuse runtime.
- Next action: Versioned schemas, exact-action approval binding, atomic consumption, controlled test tools.

### M08 Workers/recovery

- Dependencies: M05-M07.
- Status: Published worker foundation candidate #80; not integrated or connected to feature handlers.
- Candidate: 8264e0e57a1e6a8e5c0bf5080e2cee4b76404e06, private queue and Python durable worker. Python 47635344299 and runner 47635344211 passed; Database 47635344207 and Application 47635344245 pending at this checkpoint.
- Next action: Inspect competing-worker/restart/effect tests; recover permanent migration and generated types; reconcile with #77 and reverify before integrating.

### M09 Knowledge/memory

- Status: SQL repair and exact generated-type recovery published; fresh verification required.
- Current candidate: 999e50df3bf76eb7e1dd4fb2b855f374901a5869; database 47632531229 and Python 47632531196 passed. Earlier 47631938846 passed 176 pgTAP before failing generated parity; exact generated blob d01e3a984216b0826a7a4bdebbe7a265e9b5ea04 committed. Application 47632531401 passed; exact hosted runner verification and full integration still outstanding.
- PR #75 head 63730464d699b6f84f06651e10ae5a4d8797c805 renames the ambiguous terms variable and adds two assertions (23 planned). Preserve all original checks.
- Remaining: generated type parity, API, UI, worker ingestion and chat/agent integration.

### M10 Multi-agent/workflows

- Dependencies: M06-M09.
- Status: Pending.
- Candidate: Reuse agent and worker runtime.
- Next action: Bounded delegation, shared budgets, validated DAGs, approval/recovery, application integration.

### M11 Final acceptance

- Dependencies: M01-M10.
- Status: Pending.
- Candidate: PR #49; existing migration docs.
- Next action: Full security, performance, regression, exact-head verification, rollback, owner review.

## Evidence

- M01 prior head: Python [47626285724](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285724), Application [47626285662](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285662), Database [47626285659](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285659), Runner [47626285739](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626285739) report success. Application mandatory authenticated browser, bridge and provider HTTP steps report success. Both branch histories diverge from 1f4337719421e2a47296b8d30f18aca1ff175544. Only Dockerfile and .dockerignore overlap. Preserve exact other #66 blobs and all #69 files. The combined candidate requires fresh CI.
- M02 prior head: Python [47628132912](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132912), Application [47628132831](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132831), Database [47628132855](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132855), Runner [47628132851](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132851) report success. Database generated scoped usage artifact ID 15978706994 and generated types artifact ID 15978826303; staged migration is not permanent and UI remains outstanding.
- M03 Python [47626472731](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472731) failed Docker COPY because provider_health.py was excluded from build context. The current allowlist also omits provider_retry.py, provider_routing.py and provider_health_store.py. Python unit, Ruff, compile and audit steps passed; Runner [47626472836](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626472836) passed.

## Reconciliation ownership

- Usage: #71 caller-authorized reporting projection and Python API are canonical. Preserve #72 public web path and verified-user pattern, not its competing service-role summary. Consolidate the older four-argument service-role SQL reporting signature and tests before the combined gateway is accepted.
- Durable health: #72 and #73 use identical permanent health migration blob 3ee2c2378958b98e64fea16d06e437c1176a5a8d and adapter blob f56dfc9db8a273167fb798cf826b5c39ff75e928. Retain the additional conflict/read-back behavior from #73 after source review; one migration only.
- Gateway, Vault, metadata persistence: reuse #72 at 4aa5da3ac98e3feb1c5972fa1f9027cb6b3eb3f8, including scoped quota and bounded recovery. Preserve original branch history. Do not activate credentials or workers.
- Catalog: #72 model hub domain and registry snapshot contracts; #77/#50 frontend/navigation. Add real private query routes, caller authorization and narrowly scoped trusted metadata-only access, not broad service-role credentials.
- Shared generated database types: retain the #72 candidate blob temporarily for its new RPC clients. It is not combined generated parity. Recover the exact full-schema artifact from disposable CI and commit before acceptance.
- Docker and CI: union explicit module allowlists and mandatory verification, preserving runner isolation and no-force branch updates.

## Resume

Read PR #71 current head and fresh workflow runs. Verify combined ancestry, all mandatory jobs and exact tree before advancing the migration branch from 4c460ba2ccb78d557733c30e8758f32e849ce19e. In parallel, inspect PR #75 repair results and the current #72/#73/#77 source and CI. Do not duplicate existing modules, migrations or test suites. No local tests or production activity are claimed for these newly published candidates.

### Combined gateway preparation

The next candidate joins #71 at 64b517b175b626b03c1826a73f8141f9618048fe, #72 at 4aa5da3ac98e3feb1c5972fa1f9027cb6b3eb3f8 and #73 at d834a365cda70f89be7b1abf35a7cd9fb33eacc4. One health migration and one scoped usage projection are retained. The old four-argument service-role usage routine is excluded from the unreleased gateway migration; its authorization tests are ported to the canonical caller JWT RPC. Preserve the existing scoped quota and recovery tests. Full schema replay, type artifact recovery, browser and all four exact-head checks remain mandatory. Do not advance PR #49 ahead of the usage acceptance gate. Recheck intervening #72 changes before accepting the reconciled candidate.

### Reconciled gateway verification checkpoint

PR #79 contains the three-parent reconciliation. Database run 47633204283 passed 279 pgTAP assertions, migration replay, lint, Auth/RLS, concurrent quota, health CAS/restart, and generated app typecheck; its checked-in parity comparison failed as expected on the provisional blob. Exact CI-generated artifact 15980482449 was recovered; SHA-256 3c4db597a4c2f4b5ff6a351b1ae470fa830765bd0e4e8fbd54e12817f835b22a, Git blob 0c3ef55ee594f27cbe90cb67cd8f448938d40da8. Formatting artifact 15980841007 (run 47633419775) yielded exact OpenAPI blob d0027fe11668d25d5ff4afc54f9ffe5eb9c81020 and recovery route blob c7046a8e40bdbe04d053b53a62e7a4e45d73257e. Temporary formatter recovery steps removed; mandatory gates unchanged. The intervening #72 head bf3337366de5b5425bf4873391352e05ee1ad0fc incorporates #66; its organization activity files were already preserved, with overlapping env, Docker, OpenAPI, dashboard, tests and ledger reconciled through #71. Preserve its ancestry. Verify the newest #79 exact head, all four workflow conclusions and mandatory test steps. If green and central still at 64b517b175b626b03c1826a73f8141f9618048fe, fast-forward non-forced, then implement #77 actual caller-authorized snapshot query routes and BFF/UI using the established model_hub domain. Do not claim live or production acceptance.

### Model Hub resume

The accepted gateway is 41589498d9108c9db9e6b03cf1831e3dbe6e8f28. PR #77 now stacks on it while retaining the preview history. Complete permanent artifacts and fresh CI before fast-forward. The new registry reader is metadata-only. Independent #72 additional Gemini changes remain preserved but unaccepted. Durable worker foundation is the next dependency for Chat, Agent Studio, approvals and workflows.

### Model Hub generated artifacts

First candidate 95a6e35baf3c7f4fa036baa2b84cc728a382773a: Python 717 passed with only checked-in OpenAPI mismatch (47634664646); DB 293 pgTAP, actual loopback list/detail/authorization/capability checks passed (47634664578), but app typecheck failed on a relative fixture import. Corrected import; exact CLI-generated migration 20261206094423_model_hub_reader.sql (blob bc256f824d9f65e6b3a06e7e57cdc6a83778b78e) and generated DB types blob 12f8614d8d60ce09694e076c8adae8d13b997a5e committed. Retired temporary migration and schema generation steps. The OpenAPI reconstruction matches all generated path and schema digests; final formatting and exact-head contract test required. Recovered pinned Prettier blobs from ARM64 output, preserving assertions. No real provider calls. Next: inspect new exact-head CI and repair only actual failures.

### Combined Model Hub and worker foundation

Worker candidate #80 at 207f142c781643afe6c464f461b7ce9a9f477fa2 contains the permanent CLI-generated durable worker migration and exact generated types. Database 47635344207 passed all 307 pgTAP assertions and real competing workers, concurrent idempotency, lease expiry, restart fencing, cancellation, bounded retry and effect reconciliation. Its only failure was generated parity, now corrected. This tree preserves #77 ff99c442c4d3de141922086970594e8f04f0d073 ancestry, both migrations, both disposable integration checks, and unioned generated signatures provisionally; combined generated parity and all four CI gates must verify. Domain integration remains pending.

### Chat and Compare candidate extension

PR #76 preserves its original comparison implementation and now stacks on the combined worker/Hub candidate, plus the Hub provider accessible-name correction ccb0afa4c88276dd0a5f210e55b80a0a775011c9. Source includes owned conversations, idempotent submission, durable streaming deltas and results, context assembly, regeneration, individual comparison cancellation, private API, strict contracts, authenticated BFF/SSE, UI and real disposable journey tests. Offline fixture mode is deliberately restricted to GitHub-hosted loopback acceptance; no production execution. Staged migration, OpenAPI and formatting artifact recovery are branch-only until committed permanently. No integration claimed. Next: recover artifacts and verify all exact-head gates; reconcile accepted Hub/worker ancestors before accepting.

### Chat/compare verification repair

- Candidate `c601d2132de5d7f0d556d082df0b7051295b6662`: disposable database schema lint and all pgTAP passed; actual earlier integration checks passed. Offline Python integration stopped on missing `UUID` import; Python Ruff identified the same issue. Application formatting failed. Runner verification passed. No acceptance claimed.
- Restored UUID import, recovered exact pinned formatter blobs, and preserved CLI-generated migration `20261206100316_offline_conversations.sql` (byte-identical to staging). Removed temporary migration/format recovery. OpenAPI generation and type parity still require exact artifacts and rerun.

- `c4d7987e6eb49aa87b3d60a69642ecee9fa984c7`: Ruff and 739 Python tests passed; checked-in OpenAPI parity was the remaining Python failure. Application ARM64 reached unit tests and found the placeholder test missing mocks for its new server-only dependencies. Recovered the generated OpenAPI schemas/routes and retained all placeholder assertions with explicit disabled-flag mocks. Exact-head CI still required.

- Database CI `47636733693`: schema lint and 340 pgTAP assertions passed; private Python integration including offline Chat/Compare completed; checked-in generated database type parity was the remaining failure. Restored the byte-exact generated blob `dd7d48f92c48f0ec420016accf8d42419f9dfd6e` from its CI diff. Rerun all four gates.

### Accepted worker ancestry

Central fast-forwarded to worker head `8b05d9da7fd63f26e2ad74634386a1bed828bd59` after all four gates (Python 47636759254, database 47636759289, application 47636759207, runner 47636759273) passed: 728 Python, 321 web, 321 pgTAP, 38 browser, 16 provider HTTP. Actual competing workers/restart/reconciliation passed. The Chat/Compare candidate already contains the accepted Model Hub repair; reconcile the accepted worker parent, preserving all source and re-run all exact-head checks.

### Knowledge integration candidate

- Accepted Model Hub and worker engine are preserved. Chat/Compare `12fac75240c29add98c5bfe7d617c00b6a00da1a` has passed Python, database and runner; browser gate was still pending at preparation.
- PR #75 stacks on that candidate and preserves the original knowledge domain/migration. Adds fenced atomic embedding/job completion, idempotent bounded document queue, authenticated private API, strict shared contracts, BFF and document/memory UI. Real disposable Python and browser acceptance tests added. Embeddings remain deterministic local fixtures; no external model or provider calls. Staged migration and generated OpenAPI/types must be recovered from actual CI, followed by exact-head acceptance. Chat/agent retrieval context integration and full production readiness remain open.

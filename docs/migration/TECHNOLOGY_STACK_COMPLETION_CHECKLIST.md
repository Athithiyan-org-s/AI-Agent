# ThinkFrame — Technology stack completion checklist

Status: In progress. Baseline inspected 2026-12-06. This is the cross-sprint tracker for the owner's exact proposed Python-first polyglot stack, not a replacement for the phase roadmap or migration evidence.

- Target integration branch: `develop-python-first-polyglot`.
- Central migration PR: [#49](https://github.com/Athithiyan-org-s/AI-Agent/pull/49).
- Binding stack change: [PR #83](https://github.com/Athithiyan-org-s/AI-Agent/pull/83) (merged on 2026-12-07; integrated CI passed; see S1-03).
- Related records: [phase checklist](../PROMPT-STAGE-CHECKLIST.md), [execution ledger](EXECUTION_LEDGER.md), [acceptance matrix](ACCEPTANCE_MATRIX.md), [roadmap](../ROADMAP.md).
- Current progress: 3/59 tasks verified; 0/8 sprints complete. Count the task boxes below, not the number of source files or merged PRs. Update these derived counts whenever a task changes.

## Python-first functional migration extension

The current owner direction in [ADR-010](../architecture/adr/ADR-010-python-first-functional-migration.md) supersedes ADR-009's zero-TypeScript target. Retain necessary TypeScript and Next.js UI, browser integration and adapter code. Keep the other approved layers and historical evidence. The Python web candidate
advances S2-01, S2-02 and S2-03, but none is newly complete: the protected
preview is not production session, email, workspace or feature parity.
The previous web preview checkpoint `ecb293d5479cceafec94b5eef3393762801fdac9`
passed all five PR workflows (see the preview guide). The next S2-01/S2-02
candidate adds workspace selection, scoped settings and team mutations
through the existing private Python core. Twelve isolated HTTP tests
passed; new exact-head pinned CI and feature parity are pending. The
Windows path collision guard and canonical documentation cleanup were
committed in `928c04d7c07581357c8ee60bdad68cae702d6efc`. The workspace checkpoint `dd82376ea3e0a65ad0d69d721c48eae421689473` passed all five PR workflows.
The AI web extension advances S2-01/S2-02/S2-04/S2-07 using fixed core
contracts for synthetic Chat/Compare/Agent/Knowledge, legacy read-only
Model Hub, Gemini credential status/save/disconnect, and scoped usage.
Nineteen isolated HTTP tests passed at the AI UI checkpoint. The subsequent
account checkpoint passed all five PR workflows. The next candidate adds
optional encrypted restart persistence, native SSE run snapshots, a
Python-only launcher and a Python browser CI job (S2-01/S2-02/S2-07).
Thirty-two isolated HTTP tests passed and landing startup/shutdown worked.
Local Chromium was blocked by policy; exact-head CI and production session,
full browser, contract and tooling parity remain outstanding. The zero-TypeScript gate is retired. No new tests or manual validation checks are part of the migration implementation. Existing CI and historical verification records remain unchanged. Report implementation progress without changing verified completion counts.

## Partial-stack implementation increments

See [implementation-only progress](PARTIAL_STACK_IMPLEMENTATION.md) for S2-04/S2-05/S2-06, S3-02/S3-03/S3-04/S3-05, S5-01/S5-03/S5-04 and S8-01. New source advances read routing, revision-bound local semantic retrieval, a separate durable knowledge worker, a default-off claim-bound Gemini transport, custom plan executor, governed SDK bridge and local container packaging; verified counts are unchanged.

## Completion and change-control rules

This checklist covers the mandatory final stack as amended by ADR-010: Python-rendered web/HTML/CSS/browser-native JavaScript plus necessary TypeScript/React/Next.js clients, Python/FastAPI/Pydantic, Go/gRPC, Rust, custom Python agent engine and agent SDKs, LangGraph, PyTorch/Transformers, C++/llama.cpp/CUDA, Supabase/PostgreSQL/SQL/pgvector, Python/Go/Redis workers, Tauri, Swift/SwiftUI, Kotlin/Jetpack Compose, Bash/HCL/YAML/Docker/Terraform/GitHub Actions. Gemini-only user-owned API keys remain the initial hosted-provider scope. No 200+ model goal, unapproved alternative provider, paid fallback or substitute core stack.

Every implementation PR must name the applicable task IDs and update this checklist in the same PR when evidence supports a state change. Keep incomplete, failed, skipped, externally blocked and merely implemented tasks unchecked. An integrated offline fixture is not proof of live or production functionality.

For each checked task, append its acceptance evidence: verification date, branch/PR, exact tested commit SHA, relevant test counts/results and CI links, integration location, plus any remaining limitations. A check is valid only for the claimed scope. Mark a sprint complete only after every task in it is checked and its dependencies and integrated regression gates pass. Reopen affected items if later changes invalidate evidence. Record blockers and the next action rather than checking them off.

Use statuses Open, In progress, Implemented (unverified), Verified (candidate), Integrated, Blocked and Complete in task notes. Do not confuse verified candidate with integrated acceptance. Retain all accepted earlier work and test history; do not force-push, close unrelated PRs, merge, deploy, apply hosted migrations, spend money or execute live AI without explicit authorization.

Implementation complete means all applicable technical tasks have integrated evidence; production complete additionally requires authorized hosted/live/device/GPU checks, the final release gates and owner-approved deployment. Do not claim the entire stack is complete while any required task remains unchecked. If external approval is absent, record the gate as blocked and keep the final completion open.

## Verified starting point

Migration head `eaba01c51f1160af0790e2350b6b4c30e750b73f` has all four exact-head PR workflows successful: [Python Core CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652190406), [Application CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652190476), [Supabase Database CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652190360), [Hosted Runner Verification](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652190364). This validates the current integrated offline scope only.

Existing PostgreSQL durable workers, offline Chat/Compare, Model Hub read-only foundation and knowledge/pgvector ingestion must be reused rather than reimplemented. Remaining real inference and production gates are not waived.

Initial blockers:

- PR [#83](https://github.com/Athithiyan-org-s/AI-Agent/pull/83): reconciliation and single-Gemini correction passed candidate CI and were merged with explicit owner approval on 2026-12-07. Fresh integrated regression passed; the checklist candidate remains reviewable; see S1-03.
- PR [#72](https://github.com/Athithiyan-org-s/AI-Agent/pull/72): [Application CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47649706174) failed formatting; separate database push failed local Supabase startup; live Gemini transport remains disabled.
- PR [#74](https://github.com/Athithiyan-org-s/AI-Agent/pull/74): head `a50a223c577ee70ad275248ce03b43c1e8b26b24`; [Application CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652953276) failed; database PR run pending at inspection.
- PR [#82](https://github.com/Athithiyan-org-s/AI-Agent/pull/82): [Application CI](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47652721546) failed; Python and database push checks passed.
- Remaining Go/gRPC, Rust, Redis, LangGraph, training/inference/GPU, native clients and Terraform implementations require new verified work. Re-audit each item before starting.

## Sprint 1 — Branch consolidation

**Scope:** Phases 00–21, integration prerequisite.

**Status:** In progress (3/8).

- [x] **S1-01** — Audit the current repository and branch inventory; establish the exact-head migration baseline. Evidence: 33 branch names and 31 distinct head snapshots audited; PR #49 baseline `eaba01c5` has all four PR workflows green (links below).
- [x] **S1-02** — Reconcile ThinkFrame branding and knowledge ingestion into the migration branch while preserving history. Evidence: PR [#81](https://github.com/Athithiyan-org-s/AI-Agent/pull/81) and [#75](https://github.com/Athithiyan-org-s/AI-Agent/pull/75) are merged; #81 head is an ancestor of the verified migration baseline.
- [x] **S1-03** — Reconcile PR #83 with the latest migration head; fix formatting, retain ADR-008, phase prompts and single-Gemini acceptance; verify and integrate only with approval. **Integrated and verified (2026-12-07):** Reconciliation commit `c75995983d23614ae03ccc31879611e6c1f4f32e` contained migration head `eaba01c51f1160af0790e2350b6b4c30e750b73f`; all four exact-head PR checks passed: [Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47661008693), [Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47661008836), [Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47661008837), [Runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47661008751). Final source `86ebf54f8821a15858224ccfdcdc93b71eb34390` reconciles single-model Gemini acceptance and active references; all four [Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47665231220), [Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47665231228), [Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47665231214) and [Runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47665231258) workflows passed (747 Python tests, 11 subtests, 321 web tests, 8 other package tests, 16 dedicated HTTP tests, 41 browser tests, 368 pgTAP assertions). Three browser tests skipped; Python-bridge browser artifact absent, results available in logs. Owner explicitly authorized integration of this exact source; PR #83 merged as `41ba34ad168af25ce5cd72266b3824c2eca6bd34` on `develop-python-first-polyglot`, retaining both parents and the exact source tree `78018bd04979f180047f83644e01877da58cf054`. Fresh integration [Python push](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723912534) passed (747 tests, 11 subtests, 1 warning), and central PR #49 [Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723920831) and [Runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723920677) passed. All remaining integrated checks subsequently passed: [Application push](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723912535), [Database push](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723912564), central [Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723920600) and [Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47723920634). Checklist PR #84 must preserve both histories and receive fresh applicable CI and separate integration approval. Rollback: retain the previous migration and approved source SHAs; use a reviewed merge revert if required, never rewrite history. No production cutover, hosted schema changes, live inference or credentials authorized. Keep S1-03 unchecked and do not advance until all applicable combined checks and checklist integration are accepted.
- [ ] **S1-04** — Reconcile PR #72 Gemini BYOK, credential broker, quota and transport against current worker, knowledge and migration ancestry; reuse validated SQL and resolve generated artifacts.
- [ ] **S1-05** — Reconcile PR #74 agent runtime and PR #82 Model Hub preferences; fix their CI failures; preserve existing accepted tests.
- [ ] **S1-06** — Review PRs #58, #64, #65, #68, #70, #50, #78 and #27; reuse non-duplicated work, document superseded scope, and keep independent fixes intact. Do not close PRs without approval.
- [ ] **S1-07** — Run pinned formatter, lint, typecheck, unit tests, production build, authenticated browser tests, Python CI, database CI and runner verification on the final combined SHA; reconcile exact generated types/OpenAPI.
- [ ] **S1-08** — Record accepted commit ancestry, migration order, rollback and CI links; obtain owner review before integration. Preserve draft PR #49 until final approval.

### Combined delivery candidate

PRs #72, #74, #82 and #84 are reconciled together on a review candidate based on accepted `41ba34ad168af25ce5cd72266b3824c2eca6bd34`. Existing feature source blobs are preserved; shared API routes, packaging, workflows, schema contracts and model UI are combined. Gemini changes use a new forward-only migration; original SQL is unchanged. S1-04 and S1-05 remain unchecked pending actual combined CI and integration. Do not represent this candidate as live Gemini, production agents, or completed later sprints. Other branches still require scope review.

## Sprint 2 — Python backend completion

**Scope:** Phases 02–09, 19.

**Status:** Open (0/8).

- [ ] **S2-01** — Inventory every TypeScript domain route and map its Python replacement, contract, auth boundary and server-only rollout/rollback switch.
- [ ] **S2-02** — Complete FastAPI/Pydantic identity, workspace, invitations, profile/avatar, dashboard, activity and usage parity; keep the browser-session BFF thin and prevent ambiguous-write fallback.
- [ ] **S2-03** — Preserve Supabase Auth, PostgreSQL, RLS, Storage and SQL migration authority; verify two-tenant isolation, live Auth/email, recovery and hosted migration rehearsal when separately authorized.
- [ ] **S2-04** — Finish a single eligible Gemini text model with user-provided API key: masked form, encrypted Vault reference, tenant ownership, isolated credential broker, validation, rotation, revocation and audit.
- [ ] **S2-05** — Enforce independently verified strict-free account/model eligibility, atomic user/workspace/account/model quotas, claim-bound streaming, cancellation, usage reconciliation and fail-closed paid/unknown routes; disable other hosted provider paths.
- [ ] **S2-06** — Wire real Gemini transport only behind explicit authorization; no fixture or global-key fallback. Verify bounded live inference without paid usage using approved test credentials.
- [ ] **S2-07** — Finish Model Hub, chat and comparison product requirements, including favorites, history, attachments where supported, durable streams, cancellation, reconnection and usage; no artificial model-count target.
- [ ] **S2-08** — Run parity, tenant denial, secrets, concurrency, browser and exact-head integration tests; retire superseded TypeScript business logic only after equivalent behavior and rollback are demonstrated.

## Sprint 3 — Go and gRPC

**Scope:** Phases 06–09, 14, 18–19.

**Status:** Open (0/6).

- [ ] **S3-01** — Create a buildable Go gateway with pinned go.mod, versioned protobuf/gRPC contracts and reproducible code generation; document public HTTPS and private gRPC boundaries. **Candidate progress (2026-12-07):** `services/api-gateway` is a real loopback-only read gateway with fixed upstream, caller-bearer forwarding, strict route allowlist, bounded concurrency/response size and request deadlines. Local Go 1.23.2 vet, race-enabled tests (five test functions) and build passed; source/test blob hashes match the locally verified files. Go Gateway CI added. gRPC dependencies could not be fetched in the execution environment (DNS blocked); gRPC, TLS, supported production toolchain, actual FastAPI/Supabase parity, streaming and production routing remain pending. Keep S3-01 and all other Sprint 3 tasks unchecked.
- [ ] **S3-02** — Implement authenticated ingress, trusted caller/workspace propagation, route authorization, request validation, limits and TLS/service identity; Python remains domain-policy authority.
- [ ] **S3-03** — Implement bounded concurrent routing, connection pooling, deadlines, cancellation, safe retries and backpressure; never retry uncertain side effects.
- [ ] **S3-04** — Preserve Next.js session handling and streaming semantics; prove HTTP/gRPC/SSE compatibility and client reconnect against the Python core.
- [ ] **S3-05** — Add health/readiness, redacted structured logs, request correlation, metrics, graceful shutdown and documented rollback to the accepted ingress.
- [ ] **S3-06** — Run Go build, vet, tests, race detection, integration/load tests and authentication/tenant-denial tests in CI; verify exact-head deployment artifact without activating production.

## Sprint 4 — Rust and Redis

**Scope:** Phases 11, 14–16, 18–19.

**Status:** Open (0/7).

- [ ] **S4-01** — Create the Rust secure-execution service with pinned Cargo dependencies, a typed narrow contract and audited operating-system isolation; no unrestricted shell.
- [ ] **S4-02** — Enforce per-action approval, least privilege, filesystem and network allowlists, resource/time/process limits and cancellation; treat model inputs as untrusted.
- [ ] **S4-03** — Verify sandbox isolation, escape/abuse resistance, output bounds, error handling and audit without enabling unapproved external effects.
- [ ] **S4-04** — Add Redis bounded cache and dispatch coordination with tenant-aware keys, TTLs, access restrictions and safe invalidation; do not cache raw credentials or authority decisions.
- [ ] **S4-05** — Extend existing Python/Go durable workers with transactional outbox, idempotent dispatch and PostgreSQL authoritative leases/fences; keep a single durable job ledger.
- [ ] **S4-06** — Prove Redis loss/reconnect, competing workers, stale-fence denial, duplicate delivery, restart, cancellation, budget integrity and ambiguous-effect recovery.
- [ ] **S4-07** — Add Rust build/test/clippy, Redis integration and worker fault-injection CI; document resource limits, operations and rollback.

## Sprint 5 — AI intelligence engine

**Scope:** Phases 10–16, 18–19.

**Status:** Open (0/9).

- [ ] **S5-01** — Complete custom Python agent engine and approved agent SDK interfaces: versioned agents, bounded plans, steps, traces, budgets, timeouts and durable cancellation.
- [ ] **S5-02** — Complete typed tool registry, risk policies, exact-action approval binding, expiry, replay protection and authorized Rust execution; enforce policy independently of model output.
- [ ] **S5-03** — Replace offline hashed embeddings with approved production semantic embeddings; version dimensions/models, preserve citations, enforce pgvector tenant filtering and safe reindex/rollback.
- [ ] **S5-04** — Complete knowledge ingestion for approved formats, collections, retention, deletion, memory consent and authenticated Chat/agent retrieval; sandbox untrusted parsing.
- [ ] **S5-05** — Implement Python/LangGraph multi-agent orchestration with custom policy, DAG dependencies, persistent checkpoints, concurrency, loop prevention, reauthorization and recovery.
- [ ] **S5-06** — Implement React workflow builder and Python/Go durable execution with Redis coordination: validated triggers, schedules, webhooks, approvals, idempotency, pause/resume and cancellation.
- [ ] **S5-07** — Complete research/coding/doc/data and supported media verticals using the same governed runtime; unsupported Gemini capabilities remain unavailable.
- [ ] **S5-08** — Complete secure integration/marketplace foundations and business governance, usage, budgets and audit; no arbitrary extension execution or real billing without approval.
- [ ] **S5-09** — Verify end-to-end agent, tool approval, retrieval, team and workflow journeys, including prompt injection, tenant denial, budget bypass, recovery and browser tests.

## Sprint 6 — Local AI and GPU

**Scope:** Phase 17.

**Status:** Open (0/6).

- [ ] **S6-01** — Create isolated Python/PyTorch and Transformers training/model tooling, with pinned dependencies, dataset consent, model provenance, checkpoints and resource budgets.
- [ ] **S6-02** — Implement buildable C++/llama.cpp inference adapter and Python/PyTorch local execution; normalize capabilities, streaming, errors, cancellation and usage.
- [ ] **S6-03** — Implement C++/NVIDIA CUDA acceleration with validated GPU prerequisites, bounded VRAM/resource use, compatible CPU fallback and separate workload isolation.
- [ ] **S6-04** — Implement explicit local/hybrid routing, health, model management and privacy-only policies; never silently send local-only content to cloud providers.
- [ ] **S6-05** — Verify model licensing, CPU/GPU builds, representative inference and training, failure recovery, resource pressure and privacy boundaries on actual applicable hardware.
- [ ] **S6-06** — Add platform-specific build/test gates, reproducible artifacts and documentation; record any unavailable GPU hardware as blocked, not complete.

## Sprint 7 — Native applications

**Scope:** Phase 20.

**Status:** Open (0/6).

- [ ] **S7-01** — Create buildable Tauri desktop app with TypeScript UI and narrow Rust bridge; enforce file dialogs, permissions, secure settings, update and local-AI boundaries.
- [ ] **S7-02** — Create buildable Swift/SwiftUI Apple client with secure session/keychain, navigation, chat, approvals and native permissions.
- [ ] **S7-03** — Create buildable Kotlin/Jetpack Compose Android client with secure storage, navigation, chat, approvals and native permissions.
- [ ] **S7-04** — Reuse versioned Go/Python API contracts for authenticated sessions, model access, history, streaming/reconnect, files, notifications and offline drafts where supported.
- [ ] **S7-05** — Verify accessibility, permission denial, session expiry, cross-tenant denial, cancellation and unsupported-capability states across the three native clients.
- [ ] **S7-06** — Run platform-specific build and smoke CI, real applicable device/platform checks and artifact verification; signing/store publication requires approval.

## Sprint 8 — Infrastructure and production

**Scope:** Phases 02–03, 21 and final acceptance.

**Status:** Open (0/9).

- [ ] **S8-01** — Complete Docker images and reproducible multi-service local environment for web, Python, Go, Rust, Redis and isolated AI workloads; pin dependencies and use least privilege.
- [ ] **S8-02** — Implement Terraform/HCL and Bash/YAML infrastructure definitions with environment isolation, private networks, secrets references, backups and safe plan review; no apply without approval.
- [ ] **S8-03** — Extend GitHub Actions to every required language/platform, contracts, dependency/security scanning, artifact provenance and exact-head combined CI.
- [ ] **S8-04** — Implement redacted observability, health dashboards, latency/error/quota/worker metrics, alerts, incident response and recovery procedures.
- [ ] **S8-05** — Complete threat-model tests for RLS, credential leakage, OAuth, SSRF, prompt injection, sandbox escapes, replay, budget abuse and destructive actions; fix critical/high findings or record explicit owner acceptance.
- [ ] **S8-06** — Verify database backup/restore, migration rehearsal, load and failure recovery, rollback, accessibility and resource/cost boundaries.
- [ ] **S8-07** — Complete outstanding hosted Phase 04/05 acceptance, approved real Gemini free-only testing, native/GPU platform acceptance and every mandatory final-stack component; record environment-specific evidence.
- [ ] **S8-08** — Verify all Phase 01–21 exit criteria and all eight sprint checklists on the integrated release candidate; obtain explicit owner release approval.
- [ ] **S8-09** — Only after separate approval, integrate into Develop and perform controlled production deployment, smoke verification and rollback readiness. Record the release SHA, environment and owner acceptance.

## Evidence log template

For each status update, append an entry or attach the evidence to its task.

- Date:
- Task ID(s):
- Status and accepted scope:
- PR, branch and exact commit:
- Tests, CI links and target-environment evidence:
- Integration location and rollback:
- Blockers, limitations and next action:

The completion report must list completed and remaining IDs, the eight sprint statuses, exact-head CI, external gates, and any owner approval required. A green CI run alone is insufficient to mark a full sprint or production release complete.

## ADR-010 maintenance migration checkpoint (2026-12-08)

Implementation progress for S2-01, S2-02, S2-05 and S4-05: shared
Python avatar/invitation lifecycle and fixed, private Python maintenance
operations for avatar cleanup, expired AI execution recovery and durable
job reaping. The retained client provides compatibility transport.
Existing SQL lifecycle and service-only grants are preserved. The
privileged maintenance process is isolated from caller-scoped services;
rollout switches remain default-off. Python response envelopes and
bounded reports are defined in `api_contracts.py`. No provider
execution, hosted changes, manual validation or tests were performed.
No verified completion count changes.

S2-01/S2-02 continuation: active-workspace resolution and explicit
selection for the retained web now delegate to a Python caller-scoped
service under an independent rollout flag. Browser cookie transport
remains in TypeScript. Implementation is not verification; historical
verified task counts remain unchanged.

S2-01/S2-05/S2-07: migrated the dormant legacy catalog refresh and
atomic snapshot publication path to the isolated Python maintenance
process. It reuses existing Python discovery and snapshot contracts,
preserves the scheduler-facing client adapter, and rejects BYOK-mode
publication. No legacy provider was enabled. Implementation-only;
no verified checklist counts change.

## ADR-010 chat and comparison continuation

S2-01/S2-02/S2-07: Python owns the retained-client offline command
dispatcher and scope checks. Existing resource routes and caller RLS
remain authoritative. Enforce event stream budgets at the Python source
and retain browser schemas, UI and flag-off transport. The new switch
defaults off and preserves all disposable execution guards. No manual
validation or tests run; no verified checklist counts change.

S2-01/S2-02/S2-07/S5-03 continuation: connect the retained knowledge
UI to the existing Python semantic service under a separate local-only
availability gate. Keep document processing and embeddings Python-owned,
preserve disposable fixtures, retain browser file selection and session
transport. No live provider calls, model installation or validation
performed. Existing verification counts are unchanged.

## ADR-010 runtime profile consolidation

S2-02/S2-05/S5-03/S8-01 implementation: native launcher supports retained client,
optional local embeddings and knowledge worker, and isolated maintenance profiles.
Separate allowlisted child environments; explicit local mutation switches. Keep
legacy startup available. No live inference or tests/checks run. No verified
checklist count changes.

## Polyglot continuation (implementation-only)

See [polyglot continuation ledger](POLYGLOT_COMPLETION_IMPLEMENTATION.md) for source delivery and remaining requirements, including S3-01 through S3-04. Checked acceptance counts remain unchanged.

S2-01/S2-02/S2-07: migrate retained-client AI module membership,
dashboard workspace selection and dashboard profile reads to Python.
Remove redundant catalog membership access in Python mode. Preserve
existing client response contracts and rollback paths. Bind synthetic
agent submission and cancellation to workspace/resource/version in the
Python API. No live execution enabled or verification performed.

- S4-01 through S4-05 and S5-02: optional Redis wake hints and isolated typed Rust tools, see continuation ledger. No acceptance boxes changed.

- S5-05 and S6-01 through S6-05: LangGraph scheduling, local C++/llama.cpp CPU and CUDA build, local Python API and PyTorch/Transformers training source delivered; see continuation ledger. Acceptance unchanged.

S2-02/S8-01 implementation: standalone Python web has explicit direct
TLS mode, canonical origins, transport scheme enforcement, secure
cookies, HSTS and mandatory encrypted restart persistence. Shared
invitation email delivery is used in TLS mode; local manual links are
preserved. Container-compatible session storage path handling. No
distributed Python session claim or production acceptance. No tests or
manual validation performed.

- S7-01 through S7-04: native source projects with real workspace/session flows and optional local chat, see continuation ledger. No acceptance boxes changed.

- S8-01/S8-02/S8-04: local Docker Terraform module, private gRPC/metrics overlays, encrypted logical backup and redacted operational instrumentation. No acceptance boxes changed.

## ADR-010 primary local runtime cutover

S2-01/S2-02/S2-07/S8-01: root development command selects Python core
with retained interactive client and existing local mutation adapters.
Explicit legacy rollback remains. Readiness and signed avatar preview
are Python-owned in migrated mode; Gemini-only mode and isolated broker
configuration are preserved. Implementation only; no verification counts
change, no tests/checks/hosted operations performed.

- S5-03/S5-05/S5-06: caller-owned semantic reindex and durable pure Rust tool DAG execution, cancellation, bounded replay and isolated worker packaging. Implementation only; acceptance boxes unchanged.

- S5-03/S5-06/S6-04: Python web controls for semantic reindex, pure workflow composition/history/cancellation and explicit local inference. No verified acceptance change.

S2-05/S5-01/S5-03: private Gemini worker uses durable account-health
read/CAS and distinguishes actual dispatch metadata from rehearsal.
Strict unknown-cost withholding remains. Explicit local context chat
reuses caller-scoped semantic retrieval and memory access with source
revision/visibility reauthorization. No new provider or grant, no
automatic retry, no verification counts changed.

S2-02/S8-01 implementation: add opt-in same-host shared encrypted
session/PKCE records, per-session lease fencing, persisted pre-refresh
pending state and atomic logout. Preserve single-process snapshot and
browser-auth compatibility; no multi-host claim. No tests, builds or
manual CI inspection; verified counts unchanged.

- S5-01/S5-05/S5-07/S6-02/S6-04: durable local inference queue, bounded previous-turn chat and fixed local agent team execution with LangGraph scheduling, scoped retention and cancellation. Source only; no acceptance boxes changed.

- S5-07/S6-04/S7-02/S7-03/S7-04/S8-04: local chat/team history, continuation/cancellation/removal in Python and native clients, isolated operator-only retention. No acceptance boxes changed.

- S5-02/S5-08: exact-content independent approval, revocation/expiry, atomic publication and redacted audit for existing private document sharing, with Python web and gateway integration. No acceptance boxes changed.

S2-02/S5-03/S5-05/S5-07/S6-02/S8-01: extend native Python runtime
profiles to durable local chat/team, pure-tool workflow worker, approval
UI and Redis wakeup hints. Local direct chat gains explicit semantic
context integration; local durable and workflow pages use bounded SSE
snapshots. Preserve separate worker credentials, existing Docker
profiles and existing hosted/Gemini restrictions. No verified task
count changes; no tests or validation executed.

- S2-04/S2-05/S5-04: durable Gemini chat queue and exact receipt-gated answer/usage reconciliation migration; distinct independent zero verification contracts. Source only; no acceptance boxes changed.

S2-01/S2-02/S2-07/S8-01: establish a server-only Python-primary routing
boundary for the retained client under the default local launcher.
Disable direct legacy profile, avatar, workspace/member, invitation,
dashboard, catalog, readiness and administrative fallback paths in this
mode. Retain flag-off compatibility for explicit rollback; no unverified
functionality is removed. No test or verification count changes.

- Implementation: durable Gemini submission, fenced worker, withheld answer, independently attested zero-cost receipt, caller-scoped Python web and gateway, default-off Compose profile. Acceptance remains pending independently authorized provider evidence, provisioned roles and runtime verification.

- S3-02/S3-03/S3-04/S3-05/S7-03/S7-04/S8-01: explicit private HTTPS device ingress, bounded peer admission, gateway-generated correlation across HTTP/gRPC, context-chat deadline and feature-gated Gemini connection mutations. No acceptance boxes changed.

- S2-04/S2-05/S7-03/S7-04: native SwiftUI and Compose Gemini connection, explicit prompt consent, durable chat/history/cancel/forget, verified answer boundary and same-ID uncertainty handling. Source only; no acceptance boxes changed.

- S6-01/S6-03/S8-01: digest-pinned training provenance and consent, bounded steps/time and PyTorch allocator, safe epoch weights, isolated CPU/cu128 training image/profile. Runtime hardware, licensing evidence, exact optimizer resume and build acceptance remain separate; no acceptance boxes changed.

- S6-03: native C++ CUDA admission guard, one-device reservation, explicit GPU layer/memory budget, fail-closed startup and isolated CPU path. Actual GPU capacity/driver/inference acceptance remains pending; no acceptance boxes changed.

S2-01/S2-02/S2-07/S5-04/S5-07: retained Chat/Compare now use the
existing Python governed Gemini command API. Python-owned explicit
regeneration and read-only saved-answer comparison are shared with
the standalone Python web. The queue, caller scope and independently
verified zero-cost release policy remain authoritative. No live
provider operation or manual verification was performed.

- S4-05/S5-06: source-only forward migration, immutable pure-tool schedules with interval/webhook event IDs, pause/resume/revoke, bounded expiry and run counts, transactional job dispatch, caller ownership recheck, shared quotas and audit. Dedicated worker tick and gateway contracts wired; default off. No public anonymous webhook or arbitrary external action. UI integration follows. No acceptance boxes changed.

S2-02/S5-03/S5-05/S5-07/S6-04: shared validated Python DAG driver
for existing agent and local team execution; local durable worker
delegates to the common bounded plan service. Caller-bound context
team execution reuses explicit semantic retrieval and reauthorizes
all sources at every step, without persisting private retrieved
content. Existing local results, queue fences and synthetic mode
remain available. No hosted agent inference or acceptance claimed.

S2-01/S2-02/S2-07/S5-03/S5-05/S5-07/S6-04: retained Chat/Agents/
Agent Teams route to existing Python local execution when explicitly
enabled. Caller-scoped same-origin transport, saved run controls,
bounded durable updates and optional nonpersisted knowledge-context
team execution. Python validates terminal local result binding. No
new credential exposure, hosted execution or verification.

S2-02/S5-01/S5-05/S5-07: existing governed Gemini durable queue
supports explicit released-answer continuation and bounded staged
agent execution in Python and both web clients. Three fixed stages,
deterministic IDs, separate consent and receipt-gated dependency
release. No new database grants or automatic hosted dispatch.
No production verification or acceptance counts changed.

S2-02/S2-05/S5-01/S5-07: explicit native hosted Gemini profile
supervises the existing private Python core, direct-TLS web and
receipt-gated queue worker using isolated allowlisted environments.
Local runtime defaults remain unchanged; encrypted single-process
or same-host shared sessions are supported. No hosted provisioning,
runtime start, testing, validation or release acceptance performed.

S2-01/S2-02/S2-07: retained offline command transport now honors the
Python-primary deployment boundary. The legacy resource dispatcher is
available only in explicit non-primary mode; a disabled Python command
gate fails closed instead of selecting rollback. Disposable-only
execution safeguards remain unchanged. No verification performed.

S2-02/S2-07/S3-03/S5-07: shared bounded Python durable run event delivery for Gemini and local AI. Existing caller-scoped read handlers reauthorize each snapshot; held answers remain private. Explicit feature and stream allowlists extend both HTTP and mTLS gRPC transport. No provider dispatch, schema changes or verification performed.

S2-02/S2-07/S5-07: retained Gemini and local Chat/Agent Team run views now consume Python durable snapshots via shared same-origin, identity-bound SSE relays. Live answer release remains receipt-gated. No verification performed.

S2-02/S5-03/S5-05/S5-07: reusable caller-bound knowledge visibility service plus default-off Gemini context preview and exact digest confirmation for chat and agent drafts. Private author-owned sources only; no shared workspace content, automatic transfer or new provider permissions. Source implementation only.
- S5-07: local-only research, coding, document drafting and CSV analysis in Python and retained React clients, fixed server task directives, optional caller-visible retrieval and deterministic bounded numeric profiles. No remote research, arbitrary code execution, external publishing or hosted fallback. Source implementation only; acceptance unchanged.

S2-01/S2-02/S2-07/S5-07: Python and retained web private-context preview/confirmation screens for authorized Gemini chat and agent drafts. Exact outgoing payload and scope are visible before consent, and uncertain writes retain the original request identity. No hosted activation or verification.
- S5-02/S5-08: React exact-content document-sharing approval requests, independent review, revoke and explicit publication through the existing Python authorization boundary. No raw document disclosure to reviewers or automatic replay. Acceptance unchecked.
- S6-04/S8-02/S8-04/S8-06: caller-scoped local-model listener health over Python/Go/gRPC and both web clients; explicit integration settings without arbitrary connectors or provider fallback; encrypted-digest-bound local disposable PostgreSQL restore helper. No generation, restore, hosted change or acceptance performed.
- S7-01: Tauri bundled launcher now has explicit OS-backed file selection and bounded local text draft editing, selection and clearing, without remote filesystem IPC or automatic upload. Platform packaging, signing, persistent secure settings and runtime acceptance remain open.

## ADR-010 implementation closeout

The existing backend functionality covered by the migration branch is now routed to the Python core and worker implementations in the default launcher. Explicit rollback and browser-specific Auth/session SDK integration remain under ADR-010. Added durable receipt-gated Gemini/local event streams, explicit private-context preview/confirmation, PostgreSQL encrypted distributed web sessions, a unified Python local command dispatcher, independent HTTPS web startup, and PKCE verification resend. Existing CI verification counts are unchanged. Hosted database provisioning, authorization and independent cost evidence, runtime/feature acceptance, broader roadmap implementation, merge and deployment are separate gates. No verification is claimed for this source-only increment.
- S7-02/S7-03/S7-04: native foreground caller/run-bound SSE, bounded reconnect including accounting-pending Gemini answers, separate device-encrypted draft storage, explicit local file import and local prompt handoff. No automatic upload or mutation replay. Platform build, permissions, device and release acceptance remain open.
- S4-04/S4-05/S8-01/S8-02: transactional durable-job outbox SQL source, per-event and per-claim fencing, Go relay, Redis atomic bounded wake hints, isolated Compose/Terraform profile and CLI-only migration materializer. Supabase CLI unavailable in the execution environment; generated migration file, installation and runtime acceptance remain separate. Existing polling is unchanged. No verification performed.

S2-01/S2-02/S2-07/S5-05/S5-07: close retained Activity page and Python Agent Teams navigation/routing gaps. Reuse caller-bound Python activity and local command contracts in both web clients. Preserve existing authorization, explicit execution modes, local task behavior and versioned external endpoints. No verification performed.
- S4-04/S6-04/S8-04: optional tenant/deployment-scoped five-second Redis display-only health cache, current membership on each request, fresh bypass, expiry and live-probe fallback. No credential/authorization/dispatch/cost decision caching. Source-only; no acceptance checks.
- S6-01/S8-01: optional safe epoch resume through digest-approved weights, bounded AdamW accumulator and CPU/CUDA RNG safetensors, runtime/layout/configuration binding, deterministic data ordering, cumulative step budget, separate read-only resume mount and atomic final manifest. No training, dependency build or acceptance performed.

S2-01/S2-02/S2-03/S2-07/S8-01: complete hosted Python invitation transport and explicit runtime profile, core-only email credentials, exact HTTPS origin binding, and Python-primary retained runtime default. Local Compose and example configuration align caller-authorized read switches; mutation and live-execution gates remain explicit. Existing local manual links, browser Auth and explicit rollback are preserved. No verification or hosted activation performed.

S2-02/S2-07: preserve hosted invitation expiry, existing-membership conflict, retry throttling and confirmed or uncertain mail cleanup outcomes through the shared Python command transport. Bounded error bodies and allowlisted public messages prevent arbitrary upstream details from reaching the browser. No verification performed.
- S4-01/S4-02: Rust pure-tool listener now enforces canonical invocation UUIDs and a single monotonic deadline across partial reads, computation and writes, while preserving container isolation and the fixed allowlist. Source only; no build or security acceptance.

- S1-06/S2-02/S2-07: reconcile retained-web landing/auth implementation from #78 and #64 (remove the foundation card, responsive viewport layout, retain ThinkFrame branding, preserve browser Auth and prevent submit before hydration). #65 retry and #70 durable health source already present; #68 superseded by the current provider health implementation; #50 catalog source retained and extended by Model Hub. #27 legacy DeepSeek execution remains superseded by the single-Gemini scope. #58 hosted legacy schema grant repair remains separate until the actual legacy credential accessor privileges can be reviewed in the authorized environment. Existing tests and workflows untouched; no acceptance checks or PR merges.
- S7-01/S7-04: launcher-only OS secure appearance preferences, default-off Rust signed updater with build-time release origin/key, bounded same-origin manifest and package transfer, signed-version verification and explicit installation. Platform dependencies, real signing keys and release artifacts remain external. No tests, builds or release activation.

S2-01/S2-02/S2-07: migrate remaining primary-mode account/workspace mutation normalization into Python, retaining bounded JSON transport and existing response identity/error contracts. No verification performed.

S2-01/S2-02/S2-07: consolidate hosted and configured local avatar mutations behind the existing private Python core write gates. Retain loopback-only Python preview and browser multipart parsing; remove primary-mode TypeScript image policy. Preserve bounded error outcomes and lifecycle cleanup semantics. No verification performed.
- S3-03/S3-04/S6-02/S6-04: actual text-delta streaming through the local llama.cpp and Transformers adapters; bounded UTF-8 SSE parser, terminal token accounting, authenticated local-only core POST stream, shared admission/cancellation, HTTP and mTLS gRPC relay. No provider fallback, auto-retry, build or runtime verification.

S2-01/S2-03/S8-01: align Terraform Python web/core read and write gates, including explicitly enabled avatar mutations and local-only invitation preview. Bound retained multipart request parsing and avatar response transport while keeping image validation in Python. No Terraform plan/apply, tests, checks, hosted activation or deployment performed.
- S2-07/S3-04/S6-02: both web clients consume caller-bound local text deltas with byte/frame/sequence bounds, terminal text and token validation, explicit cancellation and no automatic replay. Saved/context/team/Gemini flows remain separate. No manual validation.
- S6-02/S7-02/S7-03/S7-04: actual native local text stream submission, sequence/workspace/request and terminal-token validation, foreground cancellation, partial-output discard, preserved synchronous and durable modes. No native build or live inference.

### Implementation-only continuation — S7-04, S8-04
Added permission-gated, generic on-device run alerts in the SwiftUI and
Compose clients, plus bounded authenticated worker metrics and a local
operator dashboard with interval-based alerts. These do not authorize
background push, hosted execution, production monitoring or deployment.
No builds, tests or manual CI inspection; verified task counts unchanged.

### Implementation-only continuation — S6-06, S7-06, S8-03
Added a separate, manual-dispatch-only artifact-build definition for all
server/runtime image families, CPU/CUDA workloads, desktop targets, iOS
simulator, Android and tracked infrastructure. Existing automatic workflows
are untouched. No execution, explicit test suite, CI inspection, signing,
publication, hardware verification or production activation was performed.
The source/checksum artifacts do not substitute for signed provenance,
security scanning or platform acceptance.
- S6-01/S6-02/S6-04/S8-01: isolated approved training-to-Transformers inference promotion, digest-bound license/data review, safe artifact copying, serving metadata checks, manifest-last publication and separate no-network container. No training, promotion, activation or acceptance performed.

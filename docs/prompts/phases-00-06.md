# Prompts — Phases 00–06

## 00 Planning

Inspect repository, branches, files, dependencies, workflows and README. Do not assume empty. Evaluate web/desktop/mobile, AI gateway, agent runtime, workflow engine, workers, testing and deployment. Supabase is required. Create architecture diagrams, decision records, MVP, module boundaries, data flow, security plan, risk register and roadmap. Ask approval before implementation.

## 01 Foundation

After approval, adapt/init stack. Preserve existing files and CI. Configure package manager, structure, env validation, lint/format/type checks, logging/errors, routing, tests, scripts and setup docs. Verify build/test if environment allows.

## 02 Supabase

Configure environments, migrations, generated types, initial profile/workspace/member/preferences tables, RLS and storage policies, local/test workflow. Test tenant isolation. Never expose privileged keys.

## 03 Auth/Workspaces

Signup/sign-in/sign-out, verification, password recovery, sessions, profile/avatar/preferences, personal and organization workspaces, invitations, membership, roles, switching and route guards. Enforce server-side and RLS. Test cross-tenant denial.

## 04 UI Shell

Responsive premium design system, tokens, typography, reusable controls, sidebar/topbar, workspace selector, user menu, command palette, navigation, mobile shell, accessibility and loading/error/empty states. Avoid dead module screens.

## 05 Dashboard

Use real backend data for quick actions, chats, model favorites, agent/workflow activity, docs/knowledge, usage/cost, provider health, approvals and activity. No fake metrics. Test actions and states.

## 06 Gemini Provider Engine (BYOK)

### Objective and scope (owner-approved)

Complete the Gemini-only AI execution gateway for ThinkFrame (AI-Agent). Google Gemini is the sole provider in Phase 06. Begin with one explicitly selected, currently eligible Gemini text-generation model. Users must supply their own Gemini API key (Bring Your Own Key, or BYOK) to use AI features. The owner's existing Vault entry is for approved development testing only, never an implicit shared production key. There is no minimum model-count target, multi-provider rollout or bulk catalog integration in this phase. The previous 200+ model integration plan is retired from the active Phase 06 scope. Do not implement or enable additional providers or add cross-provider fallback. Preserve existing adapters and tests without expanding them; any later expansion requires separate owner approval.

Reuse the existing Python/FastAPI core in `apps/core-api`, Next.js session and presentation boundary, Supabase Auth/PostgreSQL/Vault, RLS, generated types, scoped quota ledger, credential brokers, durable worker, health state, usage dashboard and CI. Read `AGENTS.md`, [phase checklist](../PROMPT-STAGE-CHECKLIST.md), [consolidated report](../PHASE06_CONSOLIDATED_IMPLEMENTATION.md), [revised roadmap](../requirements/ai-model-integration/10-implementation-roadmap.md) and [acceptance criteria](../requirements/ai-model-integration/09-testing-and-acceptance.md). The current scope supersedes earlier expansion targets in historical reports. Inspect the current branch, PR #72 if open, migrations, tests and exact-head CI. Preserve parallel implementation and verified work.

### 6.1 — Gemini adapter and execution contracts

Complete the existing Gemini adapter and typed model identity, capability, request, response, stream, error, usage, timeout and cancellation contracts. Keep existing modular boundaries, but do not build new provider adapters or generic endpoint registration. Text generation is the initial live acceptance capability; retain existing capability hooks for later roadmap phases and reject unsupported operations.

### 6.2 — User-provided Gemini API key and secure credential management

Implement an authenticated Connect Gemini / AI provider settings flow. Explain how users obtain a key from Google AI Studio, accept it through a secure password-style field, and submit it only once over HTTPS to the authenticated server. Do not ask users to paste actual keys into chat, issues or source. Never persist the raw key in browser storage, return it in a response, or include it in logs, URLs or telemetry. Store it encrypted in Supabase Vault through a reviewed least-privilege server-side write boundary; keep only opaque references and redacted connection metadata outside Vault. Show connection state, verification status, safe errors, replace/revoke/disconnect actions and expiry. A connection is not a live authorization.

Bind every credential to its authenticated owner, permitted workspace, Gemini account/project and provider. Personal credentials are private by default, including in shared workspaces. Any organization-level shared connection must be explicitly configured by an authorized administrator with an approved policy; otherwise deny sharing. Derive identity from verified Auth, not request fields. Enforce ownership, membership, role, RLS and server-side authorization on all connection, discovery, execution and revocation operations. Do not reuse the platform owner's key or another user's key when a key is missing, invalid, revoked or quota-exhausted.

Reuse the existing Vault binding, rotation, revocation and claim-bound runtime broker. Validate credentials through fixed official Gemini endpoints with non-billable metadata checks only after appropriate approval; separately verify project billing status and model entitlement. Enforce short claim leases and one-shot retrieval, redacted audit, TLS and restricted SQL roles. Revocation must prevent new claims; do not represent it as revoking a key already released upstream. No hosted credential provisioning or secret retrieval during development review.

### 6.3 — Authenticated Gemini gateway

Use one execution boundary for chat, agents and later modules. Resolve the caller's own authorized connection, validate the selected model and eligibility, reserve quota, atomically claim and obtain the bound credential, dispatch through the Gemini adapter, normalize events and record settlement. Enforce idempotency, bounded lifecycle, lease fencing and durable recovery. All execution paths must pass the same policy. No connection means a clear Connect Gemini prompt, not silent use of a default key.

### 6.4 — Gemini integration and controlled live acceptance

Complete the existing Gemini metadata discovery, project billing evidence, model entitlement, account quota, secure credential retrieval and production HTTP/SSE integration behind default-off flags. Verify the selected model and project against authoritative provider evidence, including terms and billing restrictions, before an explicitly approved bounded live free-only test. Use deterministic synthetic keys and mock responses for CI. DeepSeek, OpenRouter, Groq and other existing adapters are outside this phase's implementation and live-test scope.

### 6.5 — Gemini model configuration

Use the existing registry to resolve the selected Gemini model and its supported text capability, limits, status, evidence and freshness. Validate the model against official Gemini metadata and maintain bounded, tenant-authorized reads. Refresh only the required Gemini metadata and invalidate removed or stale models. Do not build a multi-provider catalog, bulk-import models or require any numerical registry capacity target. The existing Model Hub may display connection-required or unavailable states; only the eligible configured Gemini model may execute in this phase.

### 6.6 — Strict free-only enforcement

Retain the strict zero-paid-API-usage policy, including for user-provided keys. Require independently established billing-disabled project and model-specific zero-cost eligibility, current quota, approved usage/data terms and verified provider-side safeguards. Deny paid, trial-only, unknown, stale, unsupported or unverified requests; a valid key alone is insufficient. No automatic paid overage, credit consumption, alternate credential or provider fallback. Recheck authorization before dispatch; preserve unknown monetary cost as unknown and require trusted reconciliation under the existing accounting policy. Do not enable live inference without the release gates and explicit approval.

### 6.7 — Durable Gemini quotas and rate limits

Reuse the existing provider/account, model, workspace and user quota scopes and durable reservation/claim/settlement ledger. Derive trusted conservative input bounds and output caps; enforce current quota windows, exact tenant and credential binding and atomic idempotency. Prevent duplicate claims and oversubscription across workers, accounts and shared scopes. Preserve charges on ambiguous dispatch; never automatically refund or replay. Test expiration, cancellation, reconciliation and safe verified resets.

### 6.8 — Gemini request selection and safe retry

Resolve only the configured eligible Gemini model and caller-authorized key. Respect explicit model selection, health, capability and quota evidence. Report unavailable or exhausted capacity with stable errors. Implement bounded retry/backoff only when non-dispatch or another safe retry condition is proven, using fresh authorization and a new attempt reservation where required. No cross-provider fallback, automatic alternate-key selection or ambiguous replay.

### 6.9 — Production streaming, cancellation and timeouts

Complete the existing claim-bound Gemini HTTP/SSE pipeline behind an explicit default-off live gate. Enforce fixed Gemini HTTPS origins, TLS, bounded response/frame sizes, validated content, monotonic deadlines, short credential leases, disconnect propagation and cancellation before headers and during streams. Normalize text, finish and token usage events; keep unsupported operations disabled. Persist interrupted/uncertain outcomes and reconcile safely. Test malformed streams, rate limits, timeouts, cancellation, excess tokens and redaction. Mock success is not evidence of real execution.

### 6.10 — Gemini health and recovery

Reuse the durable credential-bound health store and revision-checked writes. Implement approved bounded Gemini metadata refresh, health monitoring and reservation expiry/recovery using the existing worker or protected scheduler. Verify observation provenance, cooldowns, rate-limit resets, stale snapshots, credential revocation and audited recovery. Do not run billable probes or automatically clear security/cost latches. Keep scheduling default off until concurrency, restart and operational checks pass.

### 6.11 — Usage, latency, errors and cost observability

Extend the canonical caller-scoped usage API and dashboard. Record minimized Gemini request/attempt state, workspace/user usage, reserved and observed token counts, latency, time to first text, bounded error categories, rate limits and reconciliation outcomes. Separate synthetic and real telemetry. Preserve tenant isolation and accurate unknown versus verified-zero cost; never expose API keys, private prompts or raw provider responses.

### 6.12 — Integration, security and regression verification

Add tests for the end-user connection flow, missing/invalid keys, secure storage, ownership and workspace isolation, masked connection state, rotation/revocation, no shared-key fallback, Gemini model eligibility, billing restrictions, quota concurrency, claim/stream cancellation, recovery and usage. Run configured Python lint/pytest/OpenAPI/Docker, application formatting/lint/type-check/unit/build/Playwright, disposable Supabase migrations/lint/pgTAP/RLS/Auth/type parity and runner checks on the exact final commit. Retain existing regression tests. No real keys in CI. No model-count or additional-provider acceptance gate.

### Execution order and definition of done

- Verify the latest Phase 06 implementation and CI, reconcile concurrent branch updates and fix existing failures without weakening tests.
- Complete the secure user BYOK connection, Gemini-only runtime authorization and remaining streaming, quotas, health/recovery, observability and tests. Use the existing focused branch/PR where possible.
- Obtain explicit approval before hosted migrations, restricted runtime configuration, real credential access, live provider tests, deployment or merge. Never make paid requests. If the Gemini free route cannot be safely verified, leave it disabled and report the exact blocker.
- Phase 06 is complete only when a user can securely connect their own eligible Gemini key and execute the selected Gemini text model through the verified production gateway, with all mandatory security, accounting, integration and CI checks passed. Mock or local success alone is not completion. No additional provider or bulk model integration is required.
- Preserve the owner's sequencing decision: outstanding Phase 04/05 hosted acceptance is deferred until after Phase 21 implementation. Do not mark deferred gates complete or begin unrelated phase work.

Report each of 6.1–6.12 with implementation and acceptance evidence, changed files, migrations/types, test counts, exact-head CI links, remaining blockers, commit SHA, branch and PR. Distinguish code, mock verification, disposable CI, hosted acceptance and approved live execution. Update roadmap and checklist; commit and push without merging or deploying.

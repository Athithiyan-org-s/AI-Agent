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

## 06 Provider Engine

### Objective and implementation context

Complete the production-grade, provider-agnostic AI gateway for ThinkFrame (AI-Agent). Use the existing Python/FastAPI core in `apps/core-api`, Next.js session and presentation boundary, Supabase PostgreSQL, Vault, generated types, RLS and durable worker infrastructure. Reuse working code, migrations, adapters, registry, authorization, quota ledger, health state, telemetry and CI. Do not rebuild the foundation or introduce a competing gateway.

Read `AGENTS.md`, the approved architecture decisions, [phase checklist](../PROMPT-STAGE-CHECKLIST.md), [consolidated Phase 06 implementation report](../PHASE06_CONSOLIDATED_IMPLEMENTATION.md), and the [AI model integration roadmap](../requirements/ai-model-integration/10-implementation-roadmap.md) and [testing and acceptance requirements](../requirements/ai-model-integration/09-testing-and-acceptance.md). Inspect the current GitHub branches, active Phase 06 PR (currently #72), source, migrations, tests and exact-head CI before making changes. Reconcile parallel Python migration work without losing it; retain the established caller-scoped usage and durable worker implementations. Treat historical reports as checkpoints, not proof of the current head.

Initial integration and testing providers are DeepSeek and Google Gemini. The owner has existing credential entries in Supabase Vault; use opaque references and an approved server-side broker rather than creating duplicate keys or asking for raw credentials. No additional provider account is required for initial development. Design for 200+ dynamically registered models and future compatible adapters, including OpenRouter, Groq and explicitly distinguished local inference. Existing integrations must not regress. Do not promise that 200+ hosted models are currently callable for free.

### 6.1 — Extensible provider adapter architecture

Define and maintain strict typed provider/model identities, capabilities, normalized requests, responses, stream events, usage, errors, deadlines and cancellation contracts. Keep provider-specific HTTP and SDK details inside reusable adapters, with explicit capability negotiation and a server-owned adapter registry. Preserve hooks for tool calling, structured output, embeddings, reasoning and multimodal features; implement and test each supported capability in its appropriate roadmap phase. Support adding compatible models through configuration without rebuilding the gateway. New provider integrations or custom OpenAI-compatible endpoints require explicit validation and reviewed endpoint/network allowlists; never forward a credential to an arbitrary caller-provided URL. Add contract tests and an adapter authoring guide.

### 6.2 — Secure API credential management

Complete the encrypted Vault reference lifecycle, separate least-privilege catalog and runtime brokers, account/provider/credential binding, verification expiry, revocation, rotation, health checks and redacted audit. The runtime path must require the exact authorized reservation and tenant, enforce short retrieval leases and one-shot claim semantics, and reject stale or revoked credentials. A key released into process is not itself an inference authorization. Keep secrets server-side and out of browser payloads, source, logs, URLs, traces, telemetry and test fixtures. Use dedicated SQL identities with verified TLS and constrained grants; do not provision hosted logins, retrieve actual secret values during review or use privileged owner connections without approval.

### 6.3 — Unified multi-provider gateway

Implement one authenticated, provider-independent execution boundary for chat, agents and future clients. Derive user and workspace identity from trusted Auth, select an eligible compatible model, perform central policy and durable quota checks, obtain a scoped claim, dispatch through a reviewed adapter, normalize events, settle usage and record outcomes. The private Python core owns domain logic; Next.js preserves the existing session and UI boundary. Implement bounded lifecycle states and durable worker integration with idempotency, lease fencing and recovery. No direct provider route or alternative adapter may bypass shared authorization.

### 6.4 — DeepSeek and Gemini direct integrations

Reuse existing provider keys, metadata discovery, typed adapters and synthetic HTTP/SSE tests. Complete Gemini-specific model entitlement, project billing evidence, durable request/token quotas, secure runtime credential resolution and production transport behind a default-off release gate. Validate actual free-tier project settings, current model pricing and terms using authoritative provider evidence before any live test. The DeepSeek official hosted API must remain blocked for inference unless independently verified zero-cost access is available; a stored API key or successful catalog call is not evidence of free execution. Use deterministic mock DeepSeek tests otherwise. Preserve OpenRouter and Groq support without requiring their credentials now. Implement normalized auth/rate-limit/transport errors and document setup and limitations.

### 6.5 — Dynamic registry supporting 200+ models

Persist provider/model identity, capabilities, context/output limits, pricing classification, evidence source, freshness, access state and availability independently of provider implementation. Implement scheduled and operator-authorized discovery, deduplication, bounded pagination, stale/removed model handling, evidence expiry and atomic snapshot publication. Support at least 200 registered models with a synthetic 1,000-model storage and pagination regression test; retain bounded per-provider catalog capacity. Distinguish registered, discovered, candidate, verified hosted-free and actually enabled models. Never manufacture records, unsupported capabilities or entitlement. Expose tenant-authorized registry reads for the existing Model Hub; keep full product UI work aligned with Phase 07.

### 6.6 — Strict free-only execution enforcement

Fail closed for paid, trial-only, unknown-price, stale, unverified, ineligible or unsupported routes. Require current model-specific zero-cost evidence, approved commercial-use and data policies, valid credential/account evidence, no paid overage or automatic paid fallback, and verified provider-side billing restrictions where applicable. Gemini requires independently established billing-disabled project and model entitlement evidence; catalog discovery and operator declarations alone are insufficient for live authorization. Recheck all evidence before dispatch. Treat unknown cost as unknown, never as zero; reconcile against trusted external billing evidence before declaring an attempt settled or releasing output under the strict accounting policy. No paid fallback, silent credit consumption or arbitrary weakening of the policy. The free-only release gate remains closed unless all prerequisites and explicit live-testing approval are present.

### 6.7 — Durable quotas and rate limits

Enforce atomic request and token reservations at provider, provider account, model, workspace and user levels. Use trusted provider-aware conservative input bounds plus output caps, current windows and durable idempotency keys. Reserve and claim under consistent locking; verify tenant, credential, scope and ceiling again at claim. Reject missing/exhausted limits and stale reservations. Preserve durable charges after ambiguous dispatch, support cancellation, expiration and reconciliation without automatic refunds or replay, and make replenishment operator-controlled or safely verified against provider reset information. Test concurrent workers, cross-account/shared workspace limits, duplicate claims, expiry, quota exhaustion and rollback.

### 6.8 — Intelligent routing and compatible fallback

Select only currently eligible, healthy, compatible models using server-owned capability, token, quota and freshness evidence. Preserve pinned model and credential choices unless the user explicitly enables compatible automatic selection. Implement deterministic priority and capacity-aware ranking, bounded retries/backoff, and safe fallback using a new attempt ID and fresh authorization/reservation. A fallback must never bypass free-only policy, silently change requested modality or replay an ambiguous dispatched request. Revalidate evidence and health immediately before the next attempt; report no-capacity and reconciliation-required outcomes accurately.

### 6.9 — Production streaming, cancellation and timeouts

Complete the reviewed production HTTP/SSE path using the existing claim-bound Gemini pipeline and shared decoders, with explicit default-off activation. Enforce fixed provider origins, TLS, bounded response sizes/frame counts, content validation, monotonic deadlines, credential lease checks, cancellation before headers and during streams, and disconnect propagation. Normalize text/finish/usage events; do not emit hidden reasoning or unsupported tool events. Do not retry uncertain upstream dispatch. Persist interrupted execution outcomes and reconcile token/cost evidence. Verify malformed/truncated streams, rate limits, cancellation, timeouts, excessive token usage, replay denial and secret redaction with mock transports. Mock success is not live integration evidence.

### 6.10 — Provider health monitoring and automatic recovery

Use the existing durable credential-bound account health store and revision-checked writes. Implement approved scheduled catalog/health refresh and bounded reservation recovery through the durable worker or protected scheduler entry points. Verify health observation provenance, circuit breakers, cooldowns, rate-limit reset information, stale snapshots, credential revocation and operator-reviewed recovery. Do not use synthetic observations as live health, run potentially billable probes, clear unresolved security/cost latches automatically or create duplicate work. Keep scheduling default off until authorization, concurrency, idempotency, restart and operational checks pass.

### 6.11 — Usage, latency, error and cost observability

Extend the canonical caller-scoped usage API and dashboard rather than creating another reporting ledger. Record accurate request/attempt state, provider/model/workspace usage, reserved and observed token counts, latency, time to first text, bounded error classifications, rate-limit state, fallback and reconciliation outcomes. Keep synthetic and real telemetry distinct. Protect tenant isolation and use redacted, minimized, bounded metrics; never log raw keys, full prompts or private provider responses. Store monetary values accurately and distinguish verified zero, unknown and reconciled cost. Include operational health and quota views, retention and audited administration consistent with the existing data model.

### 6.12 — Integration, security, scalability and regression verification

Run and fix all configured checks on the exact final commit: Python lint, dependency audit, pytest, OpenAPI contract parity and offline Docker packaging; application formatting, lint, type-check, unit tests, build and Playwright; disposable Supabase migration replay, lint, pgTAP, RLS/Auth, generated database type parity, quota concurrency, health/recovery and credential permission tests; and hosted runner verification. Add tests for all new behavior. Include 200+ model extensibility and 1,000-model synthetic capacity evidence, no unauthorized provider dispatch, no paid fallback, cross-tenant denial, credential rotation/revocation, ambiguous outcomes, timeouts, disconnects, safe retries and recovery. Use synthetic credentials and fixture data in CI. Do not suppress failures, weaken security assertions, mark skipped tests as passed or claim unexecuted tests.

### Execution order and release gates

- Inspect the latest Phase 06 implementation and CI. Fix current failures, preserve verified changes and reconcile concurrent branch updates before extending the runtime.
- Complete the remaining software, including the production authorization boundary, trusted candidate loading and token estimation, streaming, scheduler integration, safe routing, durable telemetry and regression suites, on a focused feature branch. Reuse existing PR #72 if open; do not fragment the remaining work into redundant PRs.
- Use the existing DeepSeek and Gemini test targets. Keep all hosted inference, live provider probes, hosted migrations, secret provisioning, deployment and integration-branch merging disabled unless explicitly approved. Do not bypass these gates merely to achieve a completion label.
- Before controlled live Gemini testing, obtain approval for hosted migration and restricted runtime configuration, confirm credential provenance and provider-side free-only billing safeguards, verify fresh model entitlement and quotas, and prove no paid fallback. Run only approved bounded free tests. If a safe live route cannot be verified, leave it disabled and document the blocker. DeepSeek mock-only verification is acceptable for adapter development but not evidence of a live free provider.
- Preserve the owner's sequencing decision: outstanding Phase 04/05 hosted acceptance is deferred until after Phase 21 implementation. Do not expand the current task into unrelated later-phase features or silently mark those deferred gates complete.

### Definition of done and required report

Every stage must have implemented code, passing relevant tests and traceable evidence. Distinguish implementation, mock verification, disposable CI, hosted acceptance and actual approved live execution. Report all 6.1–6.12 requirements individually, changed files, migrations and generated types, test counts and exact-head workflow links, registered model capacity versus verified-free availability, security decisions, remaining blockers, commit SHA, branch and PR link. Update the roadmap, stage checklist and consolidated report using evidence. Commit and push verified changes without merging or deploying.

Phase 06 is complete only when mandatory implementation and acceptance criteria are satisfied. If live billing evidence, credentials, approvals, production infrastructure or tests remain outstanding, explicitly report the affected stages as partial, testing or blocked. Continue independent implementation work that is safe without the missing prerequisites; never fabricate completion.

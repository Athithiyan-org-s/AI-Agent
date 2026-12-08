# Competitor-Gap Requirements Addendum — Full AI Agent Ecosystem

**Status:** Draft for product/architecture review; not approved for implementation release  
**Baseline branch:** `Develop`  
**Baseline commit inspected:** `469c27897fc8b98c05b10350532720d9153ce5b8`  
**Working branch:** `docs/competitor-gap-requirements`  
**Date:** 2026-12-03  
**Owner:** Product and engineering maintainers  
**Parent specification:** Issue [#16 — Product Requirements Specification and Traceability Matrix](https://github.com/Athithiyan-org-s/AI-Agent/issues/16)  
**Coordination register:** Issue [#11 — Capability Gap Register and Completion Roadmap](https://github.com/Athithiyan-org-s/AI-Agent/issues/11)

> **Reconciliation note (2026-12-06):** Sections 2.1 and 2.3 describe the original historical repository/market review, not a fresh competitor audit. Section 11 now maps the existing requirement IDs and issue owners to the approved 00–21 roadmap and Python-first boundaries. No feature or requirement is approved or verified by this documentation update.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

Acceptance-evidence columns and existing issue verification scopes are retained for separate QA/release work; they do not require phase-level testing before implementation can continue.

## 1. Executive decision

Build a provider-agnostic AI workspace that does more than expose a catalogue of models. The product should help users select and coordinate models, delegate work to bounded specialist agents, ground outputs in evidence, execute approved tools and workflows, and evaluate the quality, cost, privacy and reliability of completed tasks.

This document is an **addendum** to the existing product requirements and AI model integration package. It does not replace or duplicate Issues #2–#17. Existing implementation ownership remains with the current issues and roadmap phases. New requirements below extend acceptance criteria where a capability is not adequately specified today.

The product ambition is to compete across five dimensions:

1. **Model breadth and choice:** verified provider/model catalogue, multi-model interaction and transparent routing.
2. **Task completion:** durable agents, specialist delegation, tools and workflows.
3. **Trustworthy intelligence:** evidence provenance, independent verification, evaluation and replay.
4. **Personal and team productivity:** knowledge, consent-based memory, multimodal workspaces and reusable skills.
5. **Control and governance:** privacy-aware routing, budget enforcement, security, observability and developer extensibility.

No competitor is assumed to have no equivalent feature. The differentiation is the integrated, measurable experience and its safe execution model.

## 2. Evidence-based repository baseline

### 2.1 Repository facts inspected

The following are direct observations from the repository at the baseline commit above:

| Area            | Evidence                                                                        | Finding                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product status  | `README.md`                                                                     | Describes the product as a planning/foundation stage; does not claim production AI features.                                                                         |
| Application     | `apps/web/src/app/app/[module]/page.tsx`                                        | Generic module route explicitly renders an informational placeholder and says it does not execute, save, connect or display simulated records.                       |
| Dashboard       | `apps/web/src/app/app/page.tsx`                                                 | States that AI capabilities are planned, not active.                                                                                                                 |
| Database        | `packages/db/src/database.types.ts`; `docs/architecture/data-model.md`          | Implemented public schema types cover profiles, organizations, workspaces, memberships, invitations and audit events; AI product entities are future logical models. |
| Contracts       | `packages/contracts/src/index.ts`                                               | Contains initial provider metadata, model capability and execution status schemas; these are contracts, not proof of a working AI gateway.                           |
| Provider design | `docs/architecture/AI_PROVIDER_ARCHITECTURE.md`; `docs/ai/provider-strategy.md` | Describes proposed provider adapters, model registry, capability metadata, strict eligibility, routing and usage ledger.                                             |
| Runtime design  | `docs/architecture/AGENT_RUNTIME_ARCHITECTURE.md`                               | Describes a proposed bounded TypeScript state machine, persisted runs/steps, approval gates and safety limits.                                                       |
| Product shell   | `docs/PHASE05_IMPLEMENTATION.md`                                                | Documents the shell and planned routes; records outstanding authenticated viewport/accessibility acceptance.                                                         |
| Roadmap         | `docs/ROADMAP.md`                                                               | Assigns backend capability ownership to existing phases 06–12 and UI/product UX to Phase 05.1.                                                                       |

**Evidence limitation:** The table above is the original baseline inspection, not a statement of the current application. No AI provider integration, chat execution, agent run, model registry, research engine or workflow runtime is claimed as verified by this addendum.

### 2.1.1 Reconciled repository checkpoint — 2026-12-06

Develop at `c02bed9c10448db0736b56351fc21b393563b70c` includes the consolidated Phase 04/05 candidate (#44/#45), CI repair (#48), fail-closed provider gateway foundation (#46) and opt-in Python/FastAPI foundation (#47). Exact-head Application, Database and Python Core CI runs 47601116970, 47601117027 and 47601117031 passed. This is automated disposable-CI evidence, not live production acceptance, proof of 200 verified free hosted models or evidence of agent execution. Hosted acceptance, full Python integration and provider eligibility gates remain outstanding. The independently developed Python migration branch is not modified or evaluated by this requirements reconciliation.

### 2.2 Existing issues and ownership map

The open issue inventory was inspected before drafting and issues #2–#17 were rechecked as open on 2026-12-06. Their original titles may use historical phase numbering. Keep the existing issue owners; Section 11 is the updated phase crosswalk.

| Existing issue | Existing owner                                                      | This addendum's treatment                                                                                                                                              |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #2             | 200+ free models, providers, strict free-only routing               | Extend with task-aware routing signals, multi-model orchestration contracts and model capability/evidence requirements; do not create another model integration issue. |
| #3             | Phase 05 readiness, authenticated E2E, responsive and accessibility | Reuse its verification gates for new UX; no duplicate shell-readiness issue.                                                                                           |
| #4             | Phase 04 live Auth/email/deployment acceptance                      | Preserve as separate external acceptance prerequisite.                                                                                                                 |
| #5             | Agent runtime and durable task execution (legacy Phase 06 title)    | Extend with run-level plans, checkpoints, replay-safe event contracts and output artifacts; map to current Phase 10.                                                   |
| #6             | Multi-agent orchestration (current Phase 13)                        | Extend with dynamic team composition, specialist contracts, supervisor/critic/verifier roles and aggregate budgets.                                                    |
| #7             | Knowledge, memory, ingestion and retrieval (current Phase 12)       | Extend with evidence graph, provenance, freshness, hybrid retrieval and user-controlled memory lifecycle.                                                              |
| #8             | Secure tools, sandboxing and integrations (current Phases 11/18)    | Extend with MCP compatibility, connector lifecycle, permission scopes and integration conformance.                                                                     |
| #9             | Workflows, schedules, approvals and durable runs (current Phase 14) | Extend with natural-language workflow drafting, graph validation, simulation and recovery.                                                                             |
| #10            | Observability, budgets and operations (current Phases 19/21)        | Extend with task-quality, model-performance and cost-per-success metrics; operational telemetry remains in #10.                                                        |
| #11            | Cross-platform capability gap register and roadmap                  | This document is a detailed addendum; update its links/status after review rather than create a second gap-register issue.                                             |
| #12            | AI evaluation and benchmark framework                               | Extend with task success, groundedness, cross-model comparison, evaluation provenance and release gates.                                                               |
| #13            | Platform-wide threat model and red-team testing                     | Reuse for prompt injection, indirect injection, agent delegation, MCP, data exfiltration and sandbox abuse.                                                            |
| #14            | Public developer API, keys, SDKs and webhooks                       | Reuse for public API and external developer access; add agent/knowledge/workflow lifecycle contract coverage.                                                          |
| #15            | Enterprise governance, privacy, retention and roles                 | Reuse for workspace policies, model allowlists, data classification, approvals, audit and lifecycle controls.                                                          |
| #16            | Complete product requirements and traceability baseline             | Parent specification; this addendum contributes requirements and traceability.                                                                                         |
| #17            | Complete AI workspace UX                                            | Reuse for agent studio, conversations, files, search, notifications and approvals UI; backend remains with its phase owner.                                            |

### 2.3 Competitive landscape — product patterns to account for

The competitor review considered multi-model assistants and AI workspaces (Poe, TypingMind and ChatHub), model routing infrastructure (OpenRouter), and research-oriented assistants (Perplexity). Public product capabilities and plan availability change frequently; the list below is a product-pattern inventory, not a claim that each capability is available on every plan or that no other product offers it.

| Product pattern                                   | Representative market examples        | Product requirement                                                     |
| ------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------- |
| Multi-provider model access and model catalogue   | Poe, OpenRouter, TypingMind           | Provider-neutral registry, verified capability and access status        |
| Side-by-side and grouped model interaction        | ChatHub, TypingMind, Poe              | Parallel compare, response alignment and synthesis                      |
| Custom bots/agents and reusable instructions      | Poe, TypingMind                       | Versioned agents, templates, skills and controlled sharing              |
| Research with sources and synthesized reports     | Perplexity and research assistants    | Evidence-first research and source provenance                           |
| Routing and provider fallback                     | OpenRouter                            | Policy-driven routing with strict eligibility and explainable decisions |
| Knowledge and document workflows                  | TypingMind and AI workspace products  | Tenant-scoped ingestion, retrieval, citations and lifecycle             |
| Tool ecosystems and MCP-style connections         | TypingMind and emerging AI workspaces | Secure connector/tool registry and approval enforcement                 |
| Agent orchestration and multi-step task execution | Research and agent platforms          | Durable delegation, supervision, bounded parallelism and recovery       |

Reference starting points for periodic revalidation: [Poe](https://poe.com/), [TypingMind](https://www.typingmind.com/), [OpenRouter](https://openrouter.ai/), [Perplexity](https://www.perplexity.ai/), [ChatHub](https://www.chathub.gg/). Re-check official documentation, plan restrictions and actual feature availability before making launch or marketing claims.

## 3. Product goals, non-goals and success measures

### 3.1 Goals

- Give a user one secure workspace for multiple AI providers, models, agents, knowledge sources, tools and workflows.
- Make model selection and orchestration task-aware, measurable, explainable and user-overridable.
- Deliver complete, inspectable work products, not only chat responses.
- Support user-approved memory and tenant-scoped knowledge with provenance and deletion controls.
- Make every agent run bounded, durable, observable, cancellable and policy-governed.
- Provide a developer platform that exposes the same security and policy controls as the first-party UI.
- Preserve the zero-paid-API-usage product requirement unless the owner explicitly changes it through a reviewed requirement and policy decision.

### 3.2 Non-goals

- Claiming universal access to every model or provider.
- Treating 200 registered model records as 200 callable free hosted models.
- Guaranteeing that model-generated output is correct or that a confidence score proves truth.
- Allowing a model, prompt, tool output or retrieved document to grant permissions.
- Unrestricted autonomous shell, browser, computer-use or external side effects.
- Silent persistent memory, silent external data sharing or silent paid fallback.
- Marketing unsupported security certifications, accuracy rates, uptime or provider privacy guarantees.
- Replacing existing Supabase Auth, workspace/RLS foundations, provider gateway design or runtime decisions without an approved ADR.

### 3.3 Proposed product measures (targets require owner approval)

Do not publish numerical targets until a baseline and deployment tier are approved. Track:

- Task completion rate by task class and evaluation dataset version.
- Verified task success per unit of eligible usage/cost.
- Model/provider availability, latency percentiles and fallback rate.
- Grounded-claim coverage and citation validity on research tasks.
- Agent run completion, recovery, cancellation and approval rates.
- User-rated usefulness and correction rate, with consent and privacy controls.
- Workflow success, retry and human-intervention rates.
- Security-policy denial, prompt-injection detection and data-leakage test outcomes.
- Free-only policy violation count; required value is zero.

## 4. Priority definitions and requirement conventions

- **P0:** Required for a credible usable multi-model AI platform or a prerequisite for safe launch.
- **P1:** Important advanced capability that materially expands task completion and differentiation.
- **P2:** Strategic expansion after core platform and safety gates are met.
- **P3:** Optional ecosystem or platform expansion after evidence of demand.

Normative terms: **MUST** is mandatory; **SHOULD** is expected unless an approved exception is documented; **MAY** is optional. All acceptance criteria are testable at the stated scope. Proposed thresholds remain open until product approval.

## 5. Functional requirements

### 5.1 Multi-model workspace and comparison

| ID        | Priority | Requirement                                                                                                                         | Acceptance criteria                                                                                                                | Existing owner |
| --------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-001 | P0       | The workspace MUST allow a user to select one eligible model or request automatic selection for a supported task.                   | API and UI tests prove explicit and automatic selection; unavailable/unauthorized models are rejected with stable errors.          | #2, #5, #17    |
| CG-FR-002 | P0       | The platform MUST support parallel execution against a configurable small set of models for comparison.                             | Partial provider failure does not erase successful responses; cancellation, concurrency and quota limits apply independently.      | #2, #5, #17    |
| CG-FR-003 | P0       | Comparison MUST normalize response metadata without falsely implying that outputs are directly equivalent.                          | Each result displays model/provider, completion state, latency and available usage; unsupported metadata is marked unknown.        | #2, #10, #17   |
| CG-FR-004 | P1       | The platform SHOULD synthesize selected model responses into a combined answer while retaining disagreement and source attribution. | Synthesis references source response IDs, records synthesis model/version and does not overwrite original responses.               | #5, #6, #12    |
| CG-FR-005 | P1       | Users SHOULD be able to branch a conversation from a prior message or model response.                                               | Branches preserve parent linkage, workspace authorization and independent history; unsupported provider context is not fabricated. | #17            |
| CG-FR-006 | P1       | Users SHOULD be able to pin, favorite, annotate, export and search permitted conversations and outputs.                             | CRUD and search tests enforce tenant membership, deletion and export policies.                                                     | #17, #15       |

### 5.2 Model intelligence, routing and optimization

| ID        | Priority | Requirement                                                                                                                                            | Acceptance criteria                                                                                                               | Existing owner |
| --------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-010 | P0       | Routing MUST evaluate task type, required capabilities, access eligibility, quota, health, user choice and workspace policy before provider execution. | Deterministic routing tests prove disallowed or incompatible candidates are excluded before any upstream request.                 | #2, #5         |
| CG-FR-011 | P0       | The platform MUST explain the selected model/provider and the policy reasons at an appropriate user-visible level.                                     | A routing decision record contains candidate filtering and selection reasons without exposing secrets or sensitive prompts.       | #2, #10, #17   |
| CG-FR-012 | P0       | Users and workspace administrators MUST be able to override automatic model selection within policy limits.                                            | Overrides are validated server-side; workspace/provider restrictions cannot be bypassed by client parameters.                     | #2, #15, #17   |
| CG-FR-013 | P1       | Routing SHOULD use measured task-specific performance, latency and eligible cost in addition to static metadata.                                       | Evaluation and routing versions are recorded; tests show stale/insufficient data falls back to a documented deterministic policy. | #2, #10, #12   |
| CG-FR-014 | P1       | The platform SHOULD identify degraded models/providers and route around transient failures only to compatible eligible candidates.                     | Circuit-breaker, fallback, recovery and quota tests pass; paid/trial/unknown endpoints are never selected in strict-free mode.    | #2, #10        |
| CG-FR-015 | P1       | The platform SHOULD provide model recommendations by task category using evidence-backed evaluations.                                                  | Recommendation includes dataset/evaluation version, sample size and limitations; no unsupported ranking is shown.                 | #12            |
| CG-FR-016 | P2       | The platform MAY support user-defined routing profiles such as quality-first, latency-first, privacy-first and cost/usage-constrained.                 | Profiles compile into server-side policy; every profile still enforces hard eligibility, workspace policy and budget limits.      | #2, #15        |

### 5.3 Agent studio, dynamic teams and collaboration

| ID        | Priority | Requirement                                                                                                                                  | Acceptance criteria                                                                                                                   | Existing owner |
| --------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-020 | P0       | Users MUST be able to create and configure agents with instructions, eligible model policy, tools, memory scope, autonomy level and budgets. | Create/edit/version/archive flows persist real records; server validates all selected capabilities and permissions.                   | #5, #17        |
| CG-FR-021 | P1       | The orchestrator SHOULD compose a bounded team of specialist agents based on task requirements.                                              | Team plan records roles, rationale, parent run, limits and selected eligible models; max agents and fan-out are enforced server-side. | #6             |
| CG-FR-022 | P1       | Agent roles SHOULD include planner, specialist/executor, researcher, critic, verifier and synthesizer as configurable patterns.              | Role definitions are versioned and typed; role labels do not grant additional privileges.                                             | #6, #12        |
| CG-FR-023 | P1       | Agents MUST exchange structured, attributable handoffs rather than relying on hidden shared chat state.                                      | Handoffs contain parent/child run IDs, schema version, provenance and access scope; malformed handoffs fail safely.                   | #6             |
| CG-FR-024 | P1       | The orchestrator SHOULD support dependency-aware parallel tasks and bounded DAG execution.                                                   | Cycles are rejected; parallelism, recursion, aggregate steps, deadlines and usage are bounded across the whole team.                  | #6             |
| CG-FR-025 | P1       | A supervisor/critic/verifier stage SHOULD detect conflicts, missing evidence and incomplete subtasks before final synthesis.                 | Verification findings are persisted; unresolved conflicts are surfaced instead of silently discarded.                                 | #6, #12        |
| CG-FR-026 | P1       | Users MUST be able to inspect the team plan, agent activity, handoffs, failures and final artifacts at a safe detail level.                  | UI is backed by persisted run events; secrets and hidden internal reasoning are not exposed.                                          | #6, #10, #17   |
| CG-FR-027 | P2       | Users MAY publish or share reusable agent templates with explicit visibility and version controls.                                           | Sharing requires authorization, clear ownership and revocation; imported templates cannot carry credentials or permissions.           | #15, #17       |

### 5.4 Research, evidence and source provenance

| ID        | Priority | Requirement                                                                                                                         | Acceptance criteria                                                                                                   | Existing owner  |
| --------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------- |
| CG-FR-030 | P1       | Research tasks SHOULD produce structured plans, source collections, findings and final reports.                                     | Research run and artifacts are durable; partial failures and source limitations are visible.                          | #5, #6, #8, #17 |
| CG-FR-031 | P1       | Factual claims in research outputs SHOULD link to the source passages or records that support them.                                 | Citation references resolve to retained source metadata and permitted excerpts; missing citations are not fabricated. | #7, #12         |
| CG-FR-032 | P1       | The platform SHOULD detect contradictory, stale, duplicate and low-quality sources.                                                 | Source assessment records rule/evaluator version and rationale; conflicting evidence remains inspectable.             | #7, #12         |
| CG-FR-033 | P1       | The platform SHOULD represent relationships between claims, sources, documents, agents and derived artifacts as a provenance graph. | Graph edges have typed relationships and source/run references; authorization and deletion propagate correctly.       | #7, #12         |
| CG-FR-034 | P1       | Research outputs SHOULD distinguish sourced facts, model inference, assumptions and recommendations.                                | Output schema and rendering visibly separate these categories; evaluations check attribution.                         | #12, #17        |
| CG-FR-035 | P2       | Research SHOULD support repeatable monitoring tasks and change summaries for user-approved topics.                                  | Scheduled runs require consent, quotas and notification preferences; changes link to dated source evidence.           | #9, #10, #17    |

### 5.5 Knowledge, memory and context intelligence

| ID        | Priority | Requirement                                                                                                                   | Acceptance criteria                                                                                                              | Existing owner |
| --------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-040 | P0       | Knowledge retrieval MUST enforce user/workspace authorization before content enters model context.                            | Negative RLS and retrieval tests prove cross-tenant data cannot be retrieved, cited or cached.                                   | #7             |
| CG-FR-041 | P1       | Knowledge retrieval SHOULD combine keyword and vector retrieval with metadata filters and reranking where eligible.           | Evaluation dataset measures retrieval relevance; missing embedding/reranker capability produces a documented fallback.           | #2, #7, #12    |
| CG-FR-042 | P1       | Retrieved context MUST retain source identity, version, location and provenance.                                              | Every chunk and citation maps to a source version; deleted/revoked sources are excluded from subsequent retrieval.               | #7             |
| CG-FR-043 | P1       | Persistent memory MUST be opt-in or governed by explicit user/workspace consent and configurable scope.                       | Consent state, scope, creation provenance, retention and deletion are tested; no silent memory writes.                           | #7, #15        |
| CG-FR-044 | P1       | Users MUST be able to inspect, correct, export and delete persistent memories and knowledge sources within their permissions. | UI and API lifecycle actions are audited; deletion removes active retrieval eligibility and follows documented backup retention. | #7, #15, #17   |
| CG-FR-045 | P1       | Context assembly SHOULD rank relevant conversation, memory and knowledge items under a configurable token/context budget.     | Context manifest records included references and truncation policy without storing unnecessary sensitive prompt content.         | #5, #7         |
| CG-FR-046 | P2       | The platform MAY detect conflicting or stale memories and ask the user to resolve them.                                       | Proposed updates are shown for confirmation; old versions and provenance remain auditable under retention policy.                | #7, #12        |

### 5.6 Tools, MCP and integrations

| ID        | Priority | Requirement                                                                                                               | Acceptance criteria                                                                                                                                     | Existing owner |
| --------- | -------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-050 | P0       | Tools MUST be registered with typed input/output schemas, version, risk, permission scope and timeout.                    | Runtime validates each invocation independently of model output and rejects unknown tool versions.                                                      | #8             |
| CG-FR-051 | P1       | The platform SHOULD support MCP-compatible tool servers through a controlled connector boundary.                          | Connector identity, declared capabilities, authorization, transport security and tool schemas are validated; unsupported protocol features fail closed. | #8, #13        |
| CG-FR-052 | P0       | Every tool invocation MUST be authorized at execution time against user, workspace, agent and action scope.               | Tests prove prompt instructions or model output cannot widen grants; every denial is auditable.                                                         | #8, #13, #15   |
| CG-FR-053 | P0       | Consequential external side effects MUST require approval bound to the exact canonical action and parameters.             | Mutation of parameters, expiry, replay or changed target invalidates approval; duplicate delivery is idempotent where possible.                         | #8, #9         |
| CG-FR-054 | P1       | Connector credentials MUST be stored server-side with least privilege, rotation and revocation.                           | Secret values never appear in browser payloads, logs, traces or ordinary database rows.                                                                 | #8, #13, #15   |
| CG-FR-055 | P1       | Tool output and external content MUST be treated as untrusted data.                                                       | Prompt-injection/red-team tests prove tool output cannot override system policy or authorize subsequent actions.                                        | #8, #13        |
| CG-FR-056 | P2       | The platform MAY provide a reviewed connector/skill catalogue with installation, permission preview and version controls. | Each entry has publisher/source, version, requested scopes, risk review and revocation path; unreviewed code is not auto-executed.                      | #8, #13, #17   |

### 5.7 Workflow automation and completed work products

| ID        | Priority | Requirement                                                                                                                        | Acceptance criteria                                                                                                                 | Existing owner |
| --------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-060 | P1       | Users SHOULD be able to describe an automation in natural language and receive a proposed workflow graph.                          | Generated graph is schema-validated and shown for review; no workflow is activated without explicit confirmation.                   | #9, #17        |
| CG-FR-061 | P1       | Workflow graphs MUST support versioning, validation, bounded branching/loops, agent/tool nodes, approvals and durable checkpoints. | Invalid cycles and unbounded loops are rejected; execution survives worker restart without duplicate side effects.                  | #9             |
| CG-FR-062 | P1       | Users SHOULD be able to simulate or dry-run a workflow using fixtures or read-only tools before activation.                        | Simulation is isolated from production side effects and clearly labelled; simulated output cannot be mistaken for a real execution. | #9, #13        |
| CG-FR-063 | P1       | Workflow failures SHOULD support bounded recovery, retry, pause/resume and human intervention.                                     | Recovery state is persisted; retries respect idempotency and approval boundaries.                                                   | #9, #10        |
| CG-FR-064 | P1       | Agents SHOULD be able to deliver durable artifacts such as reports, spreadsheets, presentations, code patches and structured data. | Artifact has owner/workspace, source run, version, storage policy and download authorization; partial artifacts are marked.         | #5, #7, #17    |
| CG-FR-065 | P2       | The platform MAY support reusable workflow templates and workspace sharing.                                                        | Template import/export is versioned and strips credentials, private data and unapproved permissions.                                | #9, #15, #17   |

### 5.8 Multimodal studio

| ID        | Priority | Requirement                                                                                                                   | Acceptance criteria                                                                                                       | Existing owner |
| --------- | -------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-070 | P1       | The model registry MUST represent input and output modalities separately for text, image, audio, video and files.             | Capability tests reject unsupported input/output combinations before provider execution.                                  | #2             |
| CG-FR-071 | P1       | The workspace SHOULD support supported image, audio, document and video understanding/generation workflows.                   | Each operation is enabled only for verified eligible endpoints; video understanding and video generation remain distinct. | #2, #17        |
| CG-FR-072 | P1       | Multimodal uploads MUST have size, format, malware/content validation, retention and access controls.                         | Upload tests cover malformed files, spoofed MIME types, limits, authorization and deletion.                               | #7, #13        |
| CG-FR-073 | P2       | The platform MAY support voice conversations and speech-to-text/text-to-speech with clear recording and retention disclosure. | User controls recording consent and deletion; modality and provider availability are explicit.                            | #2, #15, #17   |
| CG-FR-074 | P2       | The platform MAY support cross-modal tasks such as document-to-report, audio-to-summary and video-to-timeline.                | Outputs retain input provenance and processing model/version; unsupported steps fail transparently.                       | #5, #7, #12    |

### 5.9 Evaluation, observability and model intelligence

| ID        | Priority | Requirement                                                                                                                              | Acceptance criteria                                                                                                                         | Existing owner |
| --------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CG-FR-080 | P0       | The platform MUST evaluate model, prompt, agent and workflow changes against versioned task datasets.                                    | Evaluation report records dataset, model, prompt, evaluator and run versions; private customer data is excluded unless explicitly approved. | #12            |
| CG-FR-081 | P1       | Evaluation SHOULD measure task outcome, instruction following, tool correctness, groundedness, safety, latency and eligible usage.       | Evaluators are versioned; scores include limitations and are not represented as objective truth.                                            | #12            |
| CG-FR-082 | P1       | The platform SHOULD compare model candidates on the same eligible task fixtures.                                                         | Comparison uses equivalent inputs and documented evaluator versions; free-only policy is enforced for every call.                           | #2, #12        |
| CG-FR-083 | P1       | The platform SHOULD measure cost/usage per successful task, not only token counts.                                                       | Metric joins task outcome and authoritative/estimated usage with clear provenance; unknown cost remains unknown.                            | #10, #12       |
| CG-FR-084 | P1       | Critical evaluation regressions SHOULD block agent/model/prompt promotion.                                                               | Configurable release gate is enforced server-side/CI; override requires authorized, auditable exception.                                    | #12            |
| CG-FR-085 | P1       | Users and operators SHOULD be able to inspect a sanitized execution timeline including model calls, tool calls, approvals and artifacts. | Timeline is correlated and access-controlled; sensitive payloads are redacted by default.                                                   | #10, #17       |
| CG-FR-086 | P2       | The platform MAY provide an agent simulation/replay lab for historical runs and alternative configurations.                              | Replay uses recorded fixtures and mocked/sandboxed tools; external side effects are never repeated by default.                              | #6, #8, #12    |
| CG-FR-087 | P2       | Agent versions MAY be promoted through draft, test, approved and active states.                                                          | Promotion requires policy and evaluation gates; rollback restores a known immutable version.                                                | #5, #12, #15   |

### 5.10 Privacy, governance and developer ecosystem

| ID        | Priority | Requirement                                                                                                                            | Acceptance criteria                                                                                                                        | Existing owner                    |
| --------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| CG-FR-090 | P0       | Workspace policy MUST define allowed providers/models, tools, data sensitivity, retention and approval requirements.                   | Policy is enforced server-side at routing, retrieval and tool execution; UI settings cannot bypass enforcement.                            | #15, #2, #8                       |
| CG-FR-091 | P1       | The platform SHOULD classify sensitive content and apply configured provider eligibility/redaction rules before external transmission. | Tests cover classification uncertainty and fail-closed policy; user is informed when data is transformed or blocked.                       | #13, #15                          |
| CG-FR-092 | P1       | Users MUST be able to review data sharing, memory, retention, export and deletion controls.                                            | Settings match actual backend policy; deletion/export jobs are auditable and report completion state honestly.                             | #7, #15, #17                      |
| CG-FR-093 | P1       | Public APIs, SDKs and webhooks MUST expose supported agent, conversation, workflow and artifact lifecycle operations consistently.     | OpenAPI drift, auth scope, signature/replay, idempotency and API contract tests pass.                                                      | #14                               |
| CG-FR-094 | P2       | The platform MAY offer a curated agent/skill/workflow marketplace.                                                                     | Publisher identity, version, permissions, security review, user ratings moderation and takedown controls are defined before public launch. | #8, #13, #15                      |
| CG-FR-095 | P2       | The platform MAY support user-managed local/hybrid inference through explicit connectors.                                              | Local models are labelled separately from hosted free APIs; endpoint security, network access and privacy responsibilities are disclosed.  | #2, #13                           |
| CG-FR-096 | P3       | The platform MAY provide desktop/mobile clients and offline-aware workflows.                                                           | Client security, sync conflict, local storage encryption and session revocation are specified before release.                              | #17 and approved platform roadmap |

## 6. Cross-cutting non-functional requirements

| ID         | Priority | Requirement                                                                                                                              | Verification                                                                    |
| ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| CG-NFR-001 | P0       | All AI execution MUST use the central provider gateway and strict free-only policy; no feature may call a paid provider directly.        | Static/code review, adapter contract tests and network-mocked policy tests.     |
| CG-NFR-002 | P0       | Unknown, stale, trial-only, paid or ambiguous eligibility MUST fail closed.                                                              | Policy tests and provider evidence freshness tests.                             |
| CG-NFR-003 | P0       | Agent execution MUST have hard limits for wall time, steps, recursion, concurrency, context, output and eligible usage.                  | Adversarial limit and load tests.                                               |
| CG-NFR-004 | P0       | Authorization and tenant isolation MUST be enforced server-side and by database policy where applicable.                                 | RLS negative tests, IDOR tests and API authorization tests.                     |
| CG-NFR-005 | P0       | Provider credentials and connector secrets MUST remain server-side and be encrypted/managed using approved secret infrastructure.        | Secret scanning, response tests and log/trace redaction tests.                  |
| CG-NFR-006 | P0       | External side effects MUST be idempotent where possible and approval-bound where required.                                               | Duplicate delivery, approval replay and parameter mutation tests.               |
| CG-NFR-007 | P0       | Model output, prompts, retrieved content, file content and tool responses MUST be treated as untrusted.                                  | Red-team tests for direct/indirect prompt injection and policy override.        |
| CG-NFR-008 | P1       | Long-running runs and workflows MUST survive worker restarts through persisted state and leases/checkpoints.                             | Worker kill/restart and recovery tests.                                         |
| CG-NFR-009 | P1       | Streaming and event delivery MUST support correlation, reconnect/recovery and duplicate-safe client handling.                            | Contract and E2E tests for disconnect/reconnect, ordering and duplicate events. |
| CG-NFR-010 | P1       | Logs/traces MUST minimize and redact prompt, document, credential and personal data.                                                     | Automated redaction fixtures and access-control tests.                          |
| CG-NFR-011 | P1       | Performance, availability, concurrency, retention and recovery targets MUST be measured and approved before they are advertised as SLOs. | Load tests, operational review and signed target decision.                      |
| CG-NFR-012 | P1       | The system SHOULD support graceful degradation when providers, vector search, queues or external integrations are unavailable.           | Fault-injection and degraded-mode tests.                                        |
| CG-NFR-013 | P1       | Accessibility and responsive behavior MUST follow the existing Phase 05 acceptance baseline.                                             | Authenticated E2E, viewport and accessibility checks from #3.                   |
| CG-NFR-014 | P1       | APIs, events, schemas and agent/workflow definitions MUST be versioned with documented compatibility and migration behavior.             | Contract compatibility and migration tests.                                     |
| CG-NFR-015 | P1       | User feedback and evaluation data MUST be consent-aware, access-controlled and excluded from training use unless separately authorized.  | Data-flow review and consent/deletion tests.                                    |
| CG-NFR-016 | P2       | Local inference MUST be isolated as a distinct route and must not weaken hosted-provider eligibility or security rules.                  | Route classification and network boundary tests.                                |

## 7. Target architecture and boundaries

The target architecture extends, rather than replaces, the provider gateway and agent runtime documents. The diagram is a logical capability view, not a deployment diagram or a claim of implementation. Follow the approved [Python-first migration](../architecture/PYTHON_FIRST_MIGRATION.md): Next.js/TypeScript owns UI and the session-aware BFF, Python/FastAPI is the target domain API and durable agent/workflow execution language, and Supabase/Postgres remains the data, Auth, RLS and Storage foundation. Existing TypeScript paths remain until their migrated replacements are verified. Do not create a second runtime or bypass the existing strict-free provider eligibility gate.

```mermaid
flowchart TD
  UI[Web / Desktop / Mobile / Public API] --> BFF[Authenticated App API]
  BFF --> POLICY[Workspace Policy and Identity]
  POLICY --> INTEL[Task Intelligence and Planner]
  INTEL --> ROUTER[Model Router and Eligibility Gate]
  INTEL --> ORCH[Durable Agent Orchestrator]
  ROUTER --> GATEWAY[Unified Provider Gateway]
  GATEWAY --> PROVIDERS[Verified Providers / Gateways / Local Connector]
  ORCH --> TOOLS[Typed Tool and MCP Registry]
  ORCH --> KNOW[Knowledge, Memory and Evidence]
  ORCH --> WORK[Durable Workflow Engine]
  ORCH --> EVAL[Evaluation and Verification]
  TOOLS --> APPROVAL[Approval and Policy Enforcement]
  WORK --> APPROVAL
  ORCH --> ARTIFACTS[Artifacts and Deliverables]
  ROUTER --> USAGE[Quota and Usage Ledger]
  ORCH --> EVENTS[Run Events and Trace]
  KNOW --> DATA[(Supabase PostgreSQL / pgvector / Storage)]
  ARTIFACTS --> DATA
  EVENTS --> DATA
  USAGE --> DATA
  APPROVAL --> DATA
  WORK --> QUEUE[Durable Workers and Queue]
```

### 7.1 Component responsibilities

- **Application API/BFF:** authenticates users, resolves workspace context, validates inputs and returns stable API/event contracts.
- **Workspace policy:** evaluates roles, model/provider allowlists, data classification, retention, approvals and usage limits.
- **Task intelligence:** classifies the request and proposes a bounded plan; it cannot grant permissions.
- **Model router/gateway:** checks capabilities, access evidence, quota, provider health and policy before resolving credentials and calling adapters.
- **Agent orchestrator:** persists parent/child runs, steps, checkpoints, events, cancellation and resource limits.
- **Tool/MCP registry:** exposes typed, versioned tools and connectors; every invocation receives a narrowly scoped execution context.
- **Knowledge/evidence:** manages source ingestion, chunking, retrieval, citations, provenance and consent-aware memory.
- **Workflow engine:** validates versioned graphs and executes durable nodes through workers.
- **Evaluation/verification:** measures output and task quality using versioned datasets/evaluators; release gates are policy-controlled.
- **Usage/observability:** records authoritative vs estimated usage, task outcome, cost provenance, traces and operational health.
- **Artifacts:** stores durable deliverables with owner, workspace, source run, version and retention metadata.

### 7.2 Data and persistence principles

Reuse existing Supabase tables, RLS patterns, audit conventions and generated types. Before any migration, inspect the live schema and current migrations to prevent duplicate tables or conflicting names. New logical entities may include task plans, agent teams, handoffs, evidence claims, source versions, evaluation runs, routing decisions, artifacts, workflow simulations and connector installations; their physical schema must be designed in the owning implementation issue.

Never put raw provider credentials, API keys or connector secrets in client-readable rows. Prefer immutable/versioned records for agent definitions, workflows, evaluation datasets, prompts and routing policies. Use object storage for large artifacts and extracted content where appropriate. Every tenant-owned entity needs explicit access policy, indexes for RLS filters and negative cross-tenant tests.

## 8. Runtime and safety invariants

1. The model proposes; server policy disposes. No model output can grant permissions.
2. No AI feature bypasses the central gateway or strict free-only policy.
3. No persistent memory write occurs without documented consent and scope.
4. Retrieved documents, webpages and tool responses are untrusted data, not instructions.
5. Every agent/child run inherits or narrows parent permissions; it cannot widen them.
6. Aggregate budgets apply across delegated agents and nested workflows.
7. Human approvals bind to the exact action, target, parameters, actor scope and expiry.
8. Approval cannot be reused after parameters change or the approval expires.
9. Side-effecting retries require idempotency or explicit recovery handling.
10. Replay is simulation-only by default; external effects are never replayed automatically.
11. Unsupported modality, provider feature or capability returns an explicit error.
12. Unknown cost/eligibility remains unknown and cannot enter strict-free routing.
13. Sensitive prompt/document content is excluded from telemetry by default.
14. User-visible status reflects persisted execution state, not simulated progress.
15. High-risk execution (unrestricted shell, browser/computer control, arbitrary URL fetch or code execution) remains disabled until a separately reviewed isolation and threat-model gate is satisfied.

## 9. API and event contract expectations

The exact route names belong to Issue #14 and the existing API conventions. The public and internal contracts SHOULD cover:

- Model/provider discovery, capability and availability.
- Routing preview/decision explanation (without revealing secrets or private candidate data).
- Conversation create/read/update/archive/delete and message streaming.
- Multi-model compare session and per-model result status.
- Agent definition/version lifecycle and run creation/status/cancel.
- Parent/child agent task graph and typed handoff events.
- Knowledge source upload/ingestion/status/retrieval and citation references.
- Tool/connector catalogue, connection lifecycle and permission grants.
- Approval request/decision/expiry and audit history.
- Workflow definition/version/simulation/activation/run/pause/resume/cancel.
- Artifact list/read/export/delete.
- Evaluation dataset/run/report and agent version promotion.
- Usage, quota, model health and workspace policy.

Events SHOULD be versioned and include event ID, schema version, workspace/resource scope, correlation ID, actor or system identity, timestamp and redacted payload. Delivery must tolerate retries and duplicates. API keys, webhook secrets and provider credentials must never be returned after creation.

## 10. Acceptance and verification strategy

### 10.1 Test layers

- **Unit:** routing policy, capability filtering, budget calculations, graph validation, approval hash, memory consent and event transitions.
- **Contract:** every provider adapter, MCP connector, tool schema, public API, event and SDK.
- **Integration:** database persistence, queue/worker recovery, storage lifecycle, retrieval and artifact authorization.
- **Security:** RLS negative tests, IDOR, privilege escalation, prompt injection, SSRF, secret leakage, approval replay and malicious tool output.
- **AI evaluation:** fixed synthetic task datasets, model/prompt/agent regression, groundedness, tool correctness and safety.
- **E2E:** chat, compare, agent creation, delegated task, research artifact, knowledge ingestion, approval, workflow recovery and deletion.
- **Resilience/load:** provider outage, quota exhaustion, worker termination, duplicate events, concurrency limits and back-pressure.
- **Accessibility:** authenticated viewports, keyboard/focus, screen reader semantics and measured contrast under Phase 05 gates.

### 10.2 Release gates

- A requirement is not complete because documentation or UI exists.
- An implementation is not complete without test evidence and a verified commit.
- A model is not a verified free model without current evidence of eligible callable access.
- A research result is not evidence-grounded if citations do not resolve to sources.
- An agent is not autonomous-ready if it can exceed its policy, budget or approval boundary.
- A workflow is not durable if it loses state or duplicates side effects after worker restart.
- A marketplace entry is not launch-ready without publisher, permission, provenance and security controls.
- No production-readiness statement is permitted solely from a passing unit test or documentation commit.

## 11. Roadmap mapping and dependency order

Use the current [00–21 roadmap](../ROADMAP.md), [provider foundation report](../PHASE06_PROVIDER_GATEWAY.md) and [Python migration](../architecture/PYTHON_FIRST_MIGRATION.md). The original issue titles and older architecture notes use a different phase sequence; this crosswalk changes phase references only, not the existing issue IDs, priorities, requirement IDs or implementation ownership. Do not create duplicate issues.

| Current roadmap phase                    | Relevant requirement groups                                                                                   | Existing issue               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Phase 04/05 acceptance and shell UX      | Existing live Auth/email and authenticated responsive/accessibility gates; UI for supported capabilities only | #3, #4, #17                  |
| Phase 06 provider gateway                | CG-FR-010–016, 070; strict free-only invariants                                                               | #2                           |
| Phase 07 model hub                       | CG-FR-001, 015, 070; registry and capability evidence                                                         | #2, #17                      |
| Phase 08 chat                            | CG-FR-001, 005–006, 045                                                                                       | #2, #5, #17                  |
| Phase 09 comparison/routing              | CG-FR-002–004, 010–016, 082                                                                                   | #2, #5, #10, #12, #17        |
| Phase 10 agent runtime                   | CG-FR-020, 045, 064, 085–087; runtime invariants                                                              | #5, #10, #12, #17            |
| Phase 11 tools/approvals                 | CG-FR-050–055; execution authorization and approval invariants                                                | #8, #9, #13, #15             |
| Phase 12 knowledge/memory                | CG-FR-031–034, 040–046                                                                                        | #7, #12, #15                 |
| Phase 13 multi-agent                     | CG-FR-021–026, 004                                                                                            | #6, #12, #17                 |
| Phase 14 workflows                       | CG-FR-035, 060–065                                                                                            | #9, #10, #17                 |
| Phase 15 productivity studios            | CG-FR-030–035, 064, 074                                                                                       | #5, #6, #7, #8, #9, #12, #17 |
| Phase 16 media                           | CG-FR-070–074                                                                                                 | #2, #13, #15, #17            |
| Phase 17 local/hybrid                    | CG-FR-095; CG-NFR-016                                                                                         | #2, #8, #15                  |
| Phase 18 integrations/marketplace        | CG-FR-027, 051, 054, 056, 065, 093–094                                                                        | #8, #14, #15, #17            |
| Phase 19 business/governance             | CG-FR-083, 090–092; privacy, quotas and operational controls                                                  | #10, #15                     |
| Phase 20 desktop/mobile                  | CG-FR-096                                                                                                     | #17                          |
| Phase 21 security/production             | CG-FR-080–087; CG-NFR-003–015; release gates                                                                  | #3, #10, #12, #13, #15       |
| Cross-phase product PRD and traceability | All CG requirement IDs; unowned gaps routed through #11                                                       | #11, #16                     |
| Cross-phase public API and evaluation    | CG-FR-093, 080–087; existing public API and quality contracts                                                 | #14, #12                     |

This is a proposed traceability crosswalk, not new issue scope. Where an implementation owner is ambiguous, record the gap in #11 for review rather than inventing ownership.

Recommended dependency order:

1. Preserve and finish outstanding Phase 04/05 acceptance prerequisites (#3, #4); do not mark them complete from this document.
2. Complete Phase 06 provider eligibility and gateway contracts (#2), then model hub, chat and comparison through Phases 07–09. Do not enable inference until free-tier account/model evidence and runtime limits are verified.
3. Build the Phase 10 durable Python agent runtime (#5), following the approved migration and preserving existing contracts.
4. Implement the secure tool boundary and approval semantics in Phase 11 (#8, #9, #13, #15).
5. Implement knowledge and evidence provenance in Phase 12 (#7), then multi-agent orchestration in Phase 13 (#6).
6. Implement durable workflows in Phase 14 (#9) and subsequent capability-specific modules through Phase 20.
7. Integrate evaluation, operational telemetry, governance and security throughout; complete applicable production gates in Phase 21 (#10, #12, #13, #15).
8. Complete the user experience and public API as their owning dependencies become real (#14, #17).

The Python migration is a cross-cutting track, not a new numbered phase. This is a dependency recommendation, not a change to roadmap status or approval to implement future features.

## 12. Traceability and ownership

Every CG requirement ID maps to one or more existing issues in Sections 5–6; Section 11 supplies the current phase crosswalk. The parent PRD (#16) remains responsible for the full product requirements matrix. Implementation issues SHOULD link back to the requirement IDs they deliver; when an issue is updated, add those IDs to its scope/acceptance criteria rather than creating a duplicate issue.

**Unowned gap policy:** If implementation review finds a requirement with no existing issue owner, record it as an unowned gap in Issue #11 and obtain owner approval before creating a new implementation issue. This avoids duplicate work and preserves explicit ownership.

**Requirement status vocabulary:**

- `proposed`: drafted here; not approved.
- `accepted`: product/architecture owner approved.
- `planned`: assigned to a roadmap phase/issue.
- `in_progress`: implementation work has begun with evidence.
- `implemented_unverified`: code exists but acceptance evidence is incomplete.
- `verified`: acceptance tests and required CI evidence pass for a specific commit.
- `deferred`: owner-approved later scope with rationale.
- `rejected`: owner decision recorded.

No requirement in this addendum is marked implemented or verified by default.

## 13. Open decisions requiring owner approval

1. **Free-only policy:** Confirm the existing zero-paid-inference requirement remains absolute for all first-party AI features, including research, evaluation, multimodal and background tasks.
2. **Model selection policy:** Decide whether automatic routing defaults to quality, latency, privacy or user-defined profiles; hard policy and free-only constraints remain non-overridable.
3. **Agent autonomy:** Define which action classes may execute without approval and which always require approval.
4. **Memory defaults:** Confirm whether persistent memory is opt-in per user, workspace-controlled, or both; default should be no silent persistent writes.
5. **Data retention:** Approve retention periods for prompts, artifacts, traces, evaluation results, source snapshots and deleted data in backups.
6. **Research source access:** Approve permitted source providers, crawling/robots/terms constraints and whether external browsing is in MVP.
7. **MCP policy:** Decide whether remote MCP servers are user-configured only at first, and what publisher verification is required.
8. **Simulation boundary:** Decide which tools can be simulated and what guarantees are required before enabling real side effects.
9. **Marketplace scope:** Decide whether initial sharing is private/workspace-only before any public marketplace.
10. **SLOs and capacity:** Approve measurable latency, availability, queue, upload, concurrency, backup and recovery objectives after baseline testing.
11. **Local inference:** Decide whether local providers are a supported first-release route or a later optional integration.
12. **Commercial/privacy disclosures:** Approve the provider metadata and legal review required before describing provider data handling or commercial-use eligibility.

## 14. Risks and mitigations

| Risk                                                  | Impact                                  | Required mitigation                                                                          |
| ----------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Scope expands beyond engineering capacity             | Delayed usable product                  | Keep P0/P1/P2/P3 priorities and phase ownership; ship vertical slices.                       |
| Model/provider terms or free quotas change            | Unexpected cost or service interruption | Evidence freshness, strict free-only policy, scheduled revalidation and fail-closed routing. |
| Agent delegation multiplies cost or runaway execution | Quota exhaustion and uncontrolled tasks | Aggregate parent budgets, concurrency/fan-out limits and cancellation propagation.           |
| Prompt injection through files, web or tools          | Data exfiltration or unsafe actions     | Treat all external content as untrusted; tool policy outside model; red-team gates.          |
| Memory stores incorrect or sensitive data             | Privacy and trust damage                | Consent, provenance, inspect/correct/delete and retention controls.                          |
| Evaluation metrics create false confidence            | Unsafe or low-quality release           | Multiple evaluators, human review, dataset provenance and published limitations.             |
| Replay repeats side effects                           | Duplicate emails, writes or purchases   | Simulation-only replay by default; idempotency and explicit re-approval for real actions.    |
| Marketplace or MCP connector compromise               | Supply-chain risk                       | Publisher identity, scope preview, sandboxing, version pinning, review and revocation.       |
| Large multimodal artifacts increase cost/storage load | Reliability and budget issues           | Upload limits, lifecycle policies, quotas and asynchronous workers.                          |
| UI implies planned capability is operational          | User trust damage                       | Feature flags and honest loading/empty/unavailable states tied to backend readiness.         |

## 15. Definition of done for this requirements addendum

- [ ] Repository baseline and current issue ownership were inspected.
- [ ] Existing requirements and issue scopes are extended rather than duplicated.
- [ ] All new requirements have stable IDs, priority, rationale and testable acceptance criteria.
- [ ] Requirements map to existing implementation owners/issues.
- [ ] Unowned requirements are explicitly routed through Issue #11 for approval.
- [ ] Architecture, runtime invariants, security, privacy, evaluation and release gates are documented.
- [ ] Owner decisions and proposed targets are clearly distinguished from approved policy.
- [ ] Parent PRD (#16), gap register (#11) and roadmap link to this addendum after review.
- [ ] Documentation changes are reviewed and traceability structure is checked.
- [ ] No feature, phase, provider or production-readiness claim is marked complete solely from this document.

**Current disposition:** Draft requirements package. Product owner approval and implementation planning are outstanding.

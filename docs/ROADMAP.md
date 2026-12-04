# AI Agent Platform Roadmap

> **Roadmap owner:** Project maintainers  
> **Primary stack:** TypeScript, Next.js App Router, React, pnpm/Turborepo, Tailwind CSS, Supabase (Auth, PostgreSQL, Storage, RLS), Vitest, Playwright, GitHub Actions.  
> **Roadmap principle:** Preserve completed foundations, implement incrementally, and require CI evidence for completion. Do not mark a phase complete based on implementation alone.  
> **Scope rule:** Product/UI enhancements are tracked in Phase 05.1. Backend capabilities remain owned by their existing phases (06–12); do not duplicate those feature scopes in UI work.

## Product requirements and competitor-gap addendum

The product-wide requirements baseline is coordinated by [Issue #16](https://github.com/Athithiyan-org-s/AI-Agent/issues/16) and the capability register by [Issue #11](https://github.com/Athithiyan-org-s/AI-Agent/issues/11). The [Competitor-Gap Requirements Addendum](product/COMPETITOR_GAP_REQUIREMENTS.md) extends existing Phase 06–12 and product UX ownership with traceable requirements; it does not change phase status or create duplicate implementation work. The addendum is a draft pending product/architecture review.

## Current status

| Phase | Scope                                                                 | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01    | Project foundation and engineering standards                          | Foundation established; verify against current repo evidence before final acceptance                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 02    | Frontend platform and application shell                               | Foundation established; verify against current repo evidence before final acceptance                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 03    | Supabase database foundation and security                             | **Complete** — hosted migrations 001–014 and security hardening documented                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 04    | Authentication, profiles, workspaces and invitations                  | **Partially complete** — implementation and automated CI pass; hosted Auth/email and live HTTPS acceptance remain outstanding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 05    | Production readiness, responsive UX, accessibility and E2E validation | **In progress** — CI remediation underway; authenticated responsive viewport and accessibility/contrast verification remain outstanding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 05.1  | Product experience and UI/UX enhancement                              | **In progress** — UX-07 cross-page consistency audit underway; app-shell navigation now gives icon-only links explicit accessible names/title (including Planned status) and mobile drawer focus lifecycle is covered by regression tests; workspace selector handles active-context failure independently, falls back safely, provides retry after membership-load failure, rejects unconfirmed/mismatched switch success responses, and associates feedback with the control; profile avatar upload feedback distinguishes a successful upload from preview-refresh failure (with regression test); team mutation errors no longer hide the members/invitation UI, with a regression test; app shell adds skip navigation and focus restoration for command palette/account/notification surfaces; topbar wraps into dedicated navigation/actions rows at widths ≤430px to avoid horizontal crowding; account/notifications dismiss on outside pointer and remain mutually exclusive; command palette arrow selection wraps; mobile drawer traps keyboard focus and locks background scroll; command palette announces results, supports Home/End, handles empty-result selection safely, traps focus and makes background shell inert (source-only; validation pending); notification popover moves focus to its close control on open and restores focus on explicit close; route changes focus the main content and avoid stale mobile-drawer trigger restoration (source-only; validation pending); workspace settings now clear stale feedback on edits, associate slug help with the field, and expose busy state; team mutations expose contextual aria-busy, invite fields have explicit labels, and editing clears stale feedback; regression tests added. Prior UX-01–06 dashboard/navigation/team/workspace/profile refinements remain implemented. Tests not executed; browser responsive/accessibility validation pending |
| 06    | Production-grade AI Agent Runtime                                     | **Next** — not started                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 07    | Multi-agent orchestration and collaboration                           | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 08    | Memory and knowledge system                                           | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 09    | Tool registry and integrations                                        | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 10    | Workflow automation and scheduling                                    | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 11    | Agent marketplace and sharing                                         | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 12    | Scale, observability and enterprise capabilities                      | Planned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

For detailed evidence, audit findings and limitations, see:

- [Phase 05.1 UX audit and implementation plan](PHASE05_1_UX_AUDIT.md)
- [UX-12–UX-21 implementation and coverage matrix](PHASE05_1_UX12_UX21_COMPLETION_MATRIX.md)
- [Phase 05.1 route and state inventory](PHASE05_1_ROUTE_STATE_INVENTORY.md)
- [Phase 03 hosted implementation report](PHASE03_HOSTED_IMPLEMENTATION.md)
- [Phase 04 hosted implementation report](PHASE04_HOSTED_IMPLEMENTATION.md)
- [Phase 05 implementation report](PHASE05_IMPLEMENTATION.md)

## Phase 05 exit criteria

Phase 05 must not be marked complete until all applicable items are verified and the latest commit has green required CI checks:

- [ ] CI workflow remediation is complete and latest required checks pass without unexplained cancellations or failures.
- [ ] Authenticated Playwright journeys pass against the controlled test environment.
- [ ] Responsive viewport verification passes at mobile, tablet and desktop sizes.
- [ ] Automated accessibility checks pass; documented manual checks cover keyboard navigation, focus visibility, semantics and contrast.
- [ ] Production build, formatting, lint, TypeScript, unit tests and database CI pass.
- [ ] Test setup is deterministic, secrets are masked, and no test credentials or secrets are committed.
- [ ] Phase report and README status accurately describe what was tested and what remains deferred.

## Phase 05.1 — Product Experience & UI/UX Enhancement

**Goal:** Audit and improve the application's existing user experience so it feels cohesive, clear, responsive and production-quality. This phase is UI/UX-focused; it does not implement or re-implement backend capabilities assigned to Phases 06–12.

### Approach

1. Inspect the actual current application, routes, layouts, components and existing behavior before designing changes.
2. Create a page-by-page UX inventory and evidence-based audit (usability, visual hierarchy, consistency, empty/loading/error states, responsive behavior and accessibility).
3. Produce a prioritized plan with concrete screens/components, scope, acceptance criteria and dependencies. Avoid speculative pages or duplicate feature proposals.
4. Implement improvements in small, reviewable increments, preserving working behavior and avoiding placeholder or mock features presented as real.
5. Validate using screenshots or browser evidence at mobile, tablet and desktop widths; run accessibility checks and existing tests; update documentation.

### UX scope (consolidated, non-duplicative)

- **Application shell and navigation:** consistent hierarchy, responsive navigation, clear active states, breadcrumbs where useful, workspace context and predictable page structure.
- **Dashboard / command overview:** make existing platform status and available actions easy to understand; prioritize actionable summaries, clear empty states and useful activity. Only show live metrics when backed by real data.
- **Chat / task experience:** improve message readability, task-vs-conversation clarity, composer ergonomics, streaming/loading/error states, attachments and controls already supported. Execution plans, tool activity, task controls and artifacts must reflect real runtime capabilities and are surfaced as they become available in Phase 06.
- **Agent configuration experience:** improve the existing agent creation/configuration forms, validation, discoverability, preview and save feedback. Runtime-specific model, tool, autonomy and safety options are wired only when implemented by Phase 06/09.
- **Task and execution visibility:** UX for task lists, status, details, history and error states; live execution timelines, replay, checkpoints and advanced controls depend on the runtime/observability implementation in Phases 06 and 12.
- **Approvals:** provide a coherent review/approval surface only for actions that actually support approval gates; authorization and policy enforcement belong to the runtime/security layers, not UI alone.
- **Knowledge, tools, workflows and marketplace surfaces:** improve navigation, consistency and progressive disclosure when these existing/planned capabilities are implemented. Detailed feature scope remains exclusively in Phases 08, 09, 10 and 11 respectively.
- **Settings and account/workspace flows:** consolidate information architecture, form quality, privacy/security explanations, validation, feedback and destructive-action confirmation; retain existing access controls.
- **Visual system:** consistent spacing, typography, color/contrast, components, iconography, responsive behavior, subtle motion, dark/light theme support where currently available, and reduced-motion support.
- **Accessibility and quality:** keyboard and focus behavior, semantic structure, accessible names, color contrast, touch target sizing, screen-reader announcements, and clear feedback for success/failure.

### Prioritization

**P0 — Audit and usability blockers**

- Current route/page inventory and UX audit.
- Fix confusing or broken navigation and core user journeys.
- Resolve responsive layout defects and accessibility blockers.
- Improve loading, error, empty and success states for existing flows.
- Establish/align shared design tokens and reusable components.

**P1 — Core product polish**

- Dashboard information hierarchy and actionable summaries.
- Chat/composer and conversation organization.
- Agent create/edit/test flows already supported.
- Task/history discoverability and details.
- Consistent feedback, validation and confirmation patterns.

**P2 — Capability-aware surfaces**

- Enhance execution inspection, approvals, knowledge, integrations, workflows, analytics and sharing UI as their owning backend phases provide real functionality.
- Avoid fake metrics, nonfunctional controls, mock integrations, and duplicated feature implementations.

### Phase 05.1 acceptance criteria

- [x] Audit is based on the actual current app and documented routes/screens (source inventory).
- [x] Dashboard clearly separates existing account/workspace actions from planned AI capabilities (source implementation; visual verification pending).
- [x] Each change has defined scope, acceptance criteria and a dependency/phase owner (UX-12–UX-21 matrix).
- [ ] Core flows are usable and visually consistent across supported breakpoints.
- [x] Dashboard and navigation distinguish implemented foundation actions from planned modules (source implementation; browser validation pending).
- [x] No duplicate feature scope or unsupported/fake functionality is introduced in this UX checkpoint.
- [ ] Existing flows and data access/security behavior are preserved.
- [ ] Accessibility review and automated checks are completed; manual keyboard/focus/contrast checks are documented.
- [ ] Screenshots/browser evidence and relevant automated tests are captured.
- [ ] Required CI checks pass; roadmap and report reflect evidence and deferred work.

## Phase 06 — Production-grade AI Agent Runtime

**Goal:** Build the safe, observable, testable execution foundation on which all agent features will depend.

### Scope

1. Agent registry and typed agent configuration, including instructions, model/provider settings, tool allowlists, memory scope, autonomy level and resource limits.
2. Runtime interfaces and lifecycle/state machine for agent runs and tasks.
3. Task creation, persistence, execution, cancellation, pause/resume where supported, retries and timeouts.
4. Model-provider abstraction, streaming and structured-output validation.
5. Context assembly and task-scoped conversation history.
6. Planning/execution loop with bounded iterations and explicit completion criteria.
7. Tool registry with schema validation, permission checks, risk classification, timeout, result validation and audit events.
8. Human-approval gates for consequential or policy-restricted actions.
9. Execution events and streaming updates to the UI.
10. Usage tracking for model/token/cost/latency where provider data is available.
11. Failure handling, idempotency, recovery and safe cancellation.
12. Unit, integration and contract tests; CI gates for runtime behavior and security boundaries.

### Proposed task lifecycle

`queued → running → awaiting_approval → running → completed`

Terminal/alternative states: `failed`, `cancelled`, `paused`, `retrying`.

### Phase 06 acceptance criteria

- Agent and task schemas are validated at boundaries.
- Runtime enforces user/workspace isolation and least-privilege tool access.
- Runs are bounded by time, iterations and configured resource budgets.
- Tool execution is logged and errors are normalized; secrets are never exposed in logs.
- A task can be observed, cancelled and safely retried where applicable.
- Model output and tool input/output are validated.
- CI passes with unit/integration tests for success, failure, retry, timeout, cancellation, approval and authorization cases.
- Documentation describes runtime contracts and supported behavior.

## Phase 07 — Multi-Agent Orchestration

- Master orchestrator and task planner.
- Specialized agent routing and delegation.
- Dependency-aware task graph (DAG).
- Parallel execution of independent subtasks with concurrency limits.
- Shared task context with scoped access.
- Supervisor and verifier/critic stages.
- Agent-to-agent handoff contracts, structured results and failure propagation.
- Human review checkpoints, budgets and stop controls.
- Simulation and evaluation tests for collaboration, routing and recovery.

**Acceptance:** Multi-agent tasks are traceable end-to-end, bounded, permission-safe and tested for partial failure and conflicting results.

## Phase 08 — Memory and Knowledge

- Working, conversation, user, agent, episodic and semantic memory types.
- Explicit user consent and retention/deletion controls for persistent memory.
- Workspace- and user-scoped knowledge sources.
- File ingestion, parsing, chunking, embeddings and vector/keyword retrieval.
- Metadata filters, relevance ranking and citation/source traceability.
- Memory write policies, deduplication, expiration and sensitive-data safeguards.
- Evaluation of retrieval quality and isolation.

**Acceptance:** Retrieval respects authorization boundaries, supports source attribution, and has tested lifecycle and deletion behavior.

## Phase 09 — Tool Registry and Integrations

- Typed tool contracts and discoverable registry.
- Per-agent and per-workspace allowlists.
- Connector authorization and encrypted secret handling.
- Tool risk classifications, approval policies, rate limits and timeouts.
- Safe execution boundaries and output validation.
- Initial integrations chosen by product priority; API, web/search, files and developer tools are candidates.
- Integration health, reconnect and audit trail.

**Acceptance:** Every tool has schema, permission, failure, logging and security tests; credentials cannot be read by unauthorized users or agents.

## Phase 10 — Workflow Automation

- Visual workflow builder and versioned definitions.
- Triggers: manual, schedule, webhook and supported events.
- Nodes: agent/task, tool, condition, branch, bounded loop, delay and approval.
- Queue/worker execution, retry policies, idempotency and checkpointing.
- Run history, pause/resume/cancel, notifications and failure recovery.
- Workflow quotas and tenant isolation.

**Acceptance:** Workflows are versioned, observable, bounded, recoverable and tested for trigger, branching, failure and authorization cases.

## Phase 11 — Agent Marketplace and Sharing

- Agent templates and versioned publishing.
- Private, workspace and public sharing scopes (only where enabled).
- Import/export with validation and safe defaults.
- Review, discovery, ratings/feedback and usage analytics as appropriate.
- No marketplace agent receives privileged access by default.

**Acceptance:** Published agents are sandboxed by permission policy, validated, versioned and auditable.

## Phase 12 — Scale, Observability and Enterprise

- Structured logs, metrics, traces and alerting.
- Agent/task dashboards and operational health.
- Queue scaling, worker isolation and back-pressure.
- Tenant quotas, rate limits, budgets and usage reporting.
- Retention, export and administrative controls.
- Enterprise roles, audit reporting and policy management.
- Disaster recovery, backup/restore and load testing.
- Security review and deployment hardening.

**Acceptance:** Load, resilience, security, tenant isolation, backup/restore and operational runbooks are validated before production claims.

## Cross-phase quality gates

Every phase must:

- Keep existing working functionality and avoid unrelated regressions.
- Include implementation, tests, documentation and migrations when applicable.
- Pass formatting, lint, type-check, unit tests, build, relevant integration/E2E, database/security checks and required GitHub Actions.
- Use secrets only through approved environment/secret stores; never commit them or expose them in logs.
- Include rollback/recovery guidance for data or infrastructure changes.
- Update this roadmap and phase-specific report with evidence, commit SHA and any deferred acceptance.
- Be reviewed for accessibility, security, privacy, reliability and cost implications.

## Architecture direction

Start with a **TypeScript-first modular monolith** and clear package boundaries. Use asynchronous workers/queues for long-running jobs when needed. Introduce additional services or languages only when a measured requirement justifies them. The platform should use provider abstractions, bounded agent autonomy, least-privilege tools, explicit approval gates and auditable execution.

### UX-08 — Workspace selector response integrity (2026-11-29)

- Prevents client state from accepting an unconfirmed workspace switch: only the exact requested ID in the successful API response updates the selection and triggers refresh.
- Error/status feedback is programmatically associated with the selector; retry label clarifies it reloads workspace data.
- Regression test added for mismatched API response. Not executed; validation pending.

### UX-09 — Team mutation error recovery (2026-11-29)

- A mutation-level error no longer incorrectly hides the team page content; the page is hidden only when initial team loading fails.
- Regression test verifies failed invitation creation keeps the Members heading and invitation form available for correction.
- Tests not executed; validation pending.

### UX-09 — Profile avatar feedback integrity (2026-11-29)

- The avatar upload endpoint's successful result is no longer conflated with a later signed-preview refresh error. Users see accurate success-with-preview-warning feedback, and the uploaded-avatar state remains reflected.
- Regression test added for preview response JSON failure after successful upload. Not executed; validation pending.

### UX-10 — Workspace settings stale-request protection (2026-11-29)

- Workspace settings now ignores stale asynchronous load responses after a workspace route change, and invalidates pending reads on effect cleanup.
- Added a regression test that resolves the old workspace request after the new workspace loads and verifies the new workspace data remains.
- Tests not executed; browser/runtime validation pending.

### UX-11 — Team stale-request protection (2026-11-29)

- Member/invitation loads and invitation retry now ignore stale responses across workspace changes and overlapping requests; pending reads are invalidated during route cleanup.
- Workspace change resets transient busy/feedback state. Added regression coverage for late member/invitation responses from the previous workspace.
- Tests not executed; browser/runtime validation pending.

# 10 — Implementation Roadmap

## Repository alignment

The repository roadmap identifies Phase 06 as the Production-grade AI Agent Runtime and the next planned backend phase after Phase 05 exit criteria. The 200+ model integration MUST be coordinated as part of the Phase 06 runtime/provider abstraction work or explicitly approved as a scoped sub-deliverable. This requirements package alone does not change roadmap status.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## Delivery stages

### Stage 0 — Repository discovery and design

- Inspect existing AI runtime, API routes, provider code, Supabase schema, secrets, auth/RLS and CI.
- Map each requirement to existing code or a planned change.
- Identify reusable components and gaps.
- Confirm provider candidates against current official pricing, API documentation and account terms.
- Produce architecture decisions and migration plan before implementation.

**Exit:** Approved gap analysis, architecture mapping, provider evidence register and implementation plan.

### Stage 1 — Provider abstraction and policy foundation

- Define typed provider adapter and normalized request/response/error contracts.
- Implement strict-free eligibility evaluation and fail-closed behavior.
- Add feature flags and safe disabled defaults.

**Exit:** No request can reach a provider without passing strict-free policy.

### Stage 2 — Initial providers and unified gateway

- Implement a small, verified provider set through unified and direct integrations.
- Validate auth, streaming, quota handling, usage and error normalization.
- Prove that direct integrations cannot bypass the central policy.

**Exit:** Each enabled adapter implements the normalized contracts and policy enforcement.

### Stage 3 — Registry and evidence-driven discovery

- Add or extend model/provider registry schema.
- Build discovery and verification jobs.
- Populate 200+ normalized records only from traceable sources.
- Report registered count and verified hosted-free count separately.

**Exit:** Registry implements integrity, evidence, freshness and count tracking.

### Stage 4 — Routing, quotas and fallback

- Implement atomic quota reservations and reconciliation.
- Add user/provider/model limits, backoff, circuit breakers and compatible fallback.
- Add stable no-capacity errors.

**Exit:** Atomic quota enforcement and compatible fallback prevent paid routing and oversubscription.

### Stage 5 — Multimodal capability integration

- Integrate chat, coding, reasoning, image generation, audio input/output, embeddings/reranking and video input/output where verified.
- Add format validation, upload limits and modality-specific errors.
- Offer local inference only as an explicitly distinct route.

**Exit:** Supported capabilities are implemented; unsupported free modalities are clearly reported.

### Stage 6 — Security, administration and observability

- Complete secrets, RLS, authorization, audit and privacy controls.
- Add provider/model status, quota, verification and fallback observability.
- Document provider setup and operational response.

**Exit:** Security controls and administrative workflows are implemented.

### Stage 7 — Rollout preparation and implementation handoff

- Implement feature flags for gradual provider rollout; enable only after authorized release verification.
- Update roadmap with implementation status; close linked issue only under its existing acceptance rules.

**Exit:** Functional implementation is complete; [testing and acceptance](09-testing-and-acceptance.md) remain separate release verification.

## Operational constraints

Provider free-tier terms and quotas change. Revalidate before enabling a provider and periodically thereafter. Do not promise unlimited free usage. Do not turn a trial or promotional credit into a permanent-free classification. If the provider does not offer a verifiable free route for a capability, keep that route disabled or use an explicitly labelled local option.

# 10 — Implementation Roadmap

## Repository alignment

The repository roadmap identifies Phase 06 as the Production-grade AI Agent Runtime and the next planned backend phase after Phase 05 exit criteria. The 200+ model integration MUST be coordinated as part of the Phase 06 runtime/provider abstraction work or explicitly approved as a scoped sub-deliverable. This requirements package alone does not change roadmap status.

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
- Add adapter contract tests.

**Exit:** No request can reach a provider without passing strict-free policy.

### Stage 2 — Initial providers and unified gateway

- Implement a small, verified provider set through unified and direct integrations.
- Validate auth, streaming, quota handling, usage and error normalization.
- Prove that direct integrations cannot bypass the central policy.

**Exit:** End-to-end smoke tests and contract tests pass for each enabled adapter.

### Stage 3 — Registry and evidence-driven discovery

- Add or extend model/provider registry schema.
- Build discovery and verification jobs.
- Populate 200+ normalized records only from traceable sources.
- Report registered count and verified hosted-free count separately.

**Exit:** Registry integrity, evidence, freshness and count tests pass.

### Stage 4 — Routing, quotas and fallback

- Implement atomic quota reservations and reconciliation.
- Add user/provider/model limits, backoff, circuit breakers and compatible fallback.
- Add stable no-capacity errors.

**Exit:** Concurrency and failure-mode tests prove no paid fallback and no quota oversubscription.

### Stage 5 — Multimodal capability integration

- Integrate chat, coding, reasoning, image generation, audio input/output, embeddings/reranking and video input/output where verified.
- Add format validation, upload limits and modality-specific errors.
- Offer local inference only as an explicitly distinct route.

**Exit:** Capability-specific tests pass; unsupported free modalities are clearly reported.

### Stage 6 — Security, administration and observability

- Complete secrets, RLS, authorization, audit and privacy controls.
- Add provider/model status, quota, verification and fallback observability.
- Document provider setup and operational response.

**Exit:** Security tests and administrative workflows pass.

### Stage 7 — CI, rollout and acceptance

- Run all application and database checks.
- Enable providers gradually behind flags.
- Verify latest required CI runs and deployment smoke tests.
- Update roadmap and close linked issue only after acceptance.

**Exit:** All mandatory acceptance criteria in [09-testing-and-acceptance.md](09-testing-and-acceptance.md) pass.

## Operational constraints

Provider free-tier terms and quotas change. Revalidate before enabling a provider and periodically thereafter. Do not promise unlimited free usage. Do not turn a trial or promotional credit into a permanent-free classification. If the provider does not offer a verifiable free route for a capability, keep that route disabled or use an explicitly labelled local option.

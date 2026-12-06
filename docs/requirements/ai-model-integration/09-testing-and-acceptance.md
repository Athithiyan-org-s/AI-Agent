# 09 — Testing and Acceptance Criteria

**Historical requirements — superseded 2026-12-06:** Earlier multi-provider and 200+ model requirements are not active Phase 06 scope. [ADR-008](../../architecture/adr/ADR-008-mandatory-polyglot-stack.md) and the [Gemini-only BYOK implementation roadmap](10-implementation-roadmap.md) override conflicting requirements. Preserve compatible security, quota and test evidence; do not enable other hosted providers or implement a model-count target.

## Required automated tests

- AT-001: Provider adapter contract tests cover authentication mapping, request/response normalization, streaming, errors and usage extraction.
- AT-002: Free-policy unit tests reject paid, trial-only, unknown, stale and disabled endpoints.
- AT-003: Routing tests select only capability-compatible, quota-available free endpoints.
- AT-004: Fallback tests cover 429, Retry-After, 5xx, timeout, circuit breaker, recovery and exhausted capacity.
- AT-005: Concurrency tests prove quota reservations cannot oversubscribe configured internal limits.
- AT-006: Security tests verify secrets are not returned to clients or written to logs.
- AT-007: Authorization/RLS tests cover user, workspace and administrator boundaries.
- AT-008: Multimodal contract tests cover supported input/output formats and explicit unsupported-capability behavior.
- AT-009: Discovery tests prove unknown pricing remains ineligible and stale evidence is handled safely.
- AT-010: API integration tests cover authentication, validation, errors, streaming and request correlation.

## Acceptance checklist

- [ ] Existing repository architecture and Phase 06 roadmap alignment are documented.
- [ ] Both unified gateway and direct provider adapters are implemented and tested.
- [ ] At least 200 distinct model records exist.
- [ ] Verified hosted-free model count is separately calculated and evidence-backed.
- [ ] No trial, paid, unknown or local-only record is misreported as a verified hosted-free API model.
- [ ] All seven requested capability groups are represented and implemented where verified free endpoints exist.
- [ ] Video understanding and generation are separately classified.
- [ ] Paid routes and paid fallback are impossible under strict-free mode.
- [ ] Exhausted free capacity returns a stable non-billing error.
- [ ] Quota reservation, reconciliation, reset and concurrent access are tested.
- [ ] Provider secrets remain server-side and are redacted.
- [ ] RLS, authentication and admin authorization tests pass.
- [ ] Provider evidence and verification freshness are visible to administrators.
- [ ] Operational documentation and provider setup instructions are complete.
- [ ] Formatting, lint, type-check, unit tests, production build and relevant browser tests pass.
- [ ] Supabase migration replay, database lint, database security tests and generated-type checks pass.
- [ ] Latest required Application CI and Database CI workflows pass on the implementation commit.

## Release gate

The feature MUST NOT be described as complete or production-ready while any mandatory acceptance item is unchecked. If a modality lacks a qualifying free endpoint, document it as unavailable/local-only rather than weakening the free-only policy.

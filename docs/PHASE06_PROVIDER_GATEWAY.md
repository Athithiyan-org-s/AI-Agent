# Phase 06 — Provider gateway

Status: In Progress. The owner requested starting the next phases on a
separate development branch. Phase 04 and 05 remain release and merge gates;
this is not an acceptance or deployment exception.

## First implementation slice (issue #2)

The existing Phase 10 agent runtime draft (#27, historically called Phase 06
in issue #5) is preserved unchanged. Follow the 00–21 roadmap's provider-first
sequence. This slice introduces a normalized provider discovery contract,
a fixed-origin OpenRouter adapter and a verified-account/active-workspace
catalog endpoint. It does not expose an inference route or read provider keys.

- GET /api/ai/models?offset=0&limit=25&candidatesOnly=true
- Explicit pagination and counts for discovered records, catalog zero-price
  candidates and individually verified hosted-free models (zero).
- Bounded response size, timeout, single-flight refresh and a short cache
  for public metadata only. No stale fallback or arbitrary endpoint input.
- Strict decimal checks, no trial assumptions, no inference authorization
  based on catalog price or free-variant naming.
- Unknown commercial rights, billing requirements, quotas and callable
  access remain unknown. No model is marked eligible.

## Evidence and policy

Official sources reviewed 2026-12-05:

- [Model list API](https://openrouter.ai/docs/api/api-reference/models/get-models)
- [Free model policy](https://openrouter.ai/collections/free-models)
- [Provider pricing](https://openrouter.ai/pricing)

The official catalog exposes model IDs, modalities and pricing fields.
A published zero price or a free variant does not establish account-level
access, durable free eligibility, actual quota or permission to send data.
Pricing and availability can change; do not use catalog discovery as proof
of the 200+ verified hosted-free target. Direct providers remain pending.

## Acceptance gates

- [ ] CI and regression tests on this exact draft head.
- [ ] Controlled live catalog request in an approved test environment.
- [ ] Database-backed registry and credential reference design with RLS.
- [ ] Individually verified endpoint/account evidence, terms, quotas, and
      fail-closed policy with atomic reservation and usage reconciliation.
- [ ] Tested direct and unified adapters, streaming, cancellation and
      safe fallback, with no paid or trial routes.
- [ ] Complete Phase 04/05 external and integrated release gates.

No inference, credential read, schema migration, hosted mutation, purchase,
merge, or deployment was performed. No new dependency is introduced.

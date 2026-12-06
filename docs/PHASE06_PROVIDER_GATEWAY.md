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

## Second implementation slice — registry and quota staging

A normalized registry schema, atomic snapshot import and service-only account
evidence and quota reservation are staged in
`supabase/schema-drafts/phase06-provider-registry.sql`. CI uses
`supabase migration new phase06_provider_registry` on a disposable hosted
runner and copies this draft into the CLI-created file before local replay.
The timestamped file has not yet been committed: capture its generated path,
verify replay and pgTAP, then commit the migration and remove the temporary
generation step. Never execute these changes against the hosted project
without approval.

Five tables enforce forced RLS and explicit service-only grants. The registry
stores snapshots separately from model records. The import accepts normalized
unverified discovery metadata, not verified entitlements. The reservation
checks active non-viewer workspace membership, current free-only account
metadata, a recent catalog candidate, separately verified model evidence and
an unexpired local account request cap. The account row lock serializes quota
updates; duplicate request IDs cannot reserve twice. A reservation is not
an inference grant. The existing policy still denies all inference.

The 19 pgTAP assertions use synthetic identities and 201 synthetic catalog
records inside a rolled-back transaction. They are not evidence of 201 live
models or provider access. No account evidence or quota is seeded for use.
The catalog API remains live discovery; a trusted refresh/registry read
integration, generated database types, verification-history retention,
credential references, quota-window rollover/reconciliation, provider/model/
user limits, concurrent runtime tests and live provider access remain open.

The [current OpenRouter free-model policy](https://openrouter.ai/collections/free-models)
and [pricing](https://openrouter.ai/pricing) distinguish limited free variants
from paid or funded-account offerings. No quota value in the fixture
represents a provider guarantee. Supabase's [Data API security guidance](https://supabase.com/docs/guides/api/securing-your-api)
requires explicit grants together with RLS; both are included. No hosted
changes or inference calls were made.

## Third implementation slice — persistent refresh and registry reads

Run 47544706693 generated
`20261205165445_phase06_provider_registry.sql`, applied the draft schema and
passed database lint. pgTAP stopped at a duplicate personal workspace fixture
because signup provisions one automatically. The fixture now reuses that
workspace; the migration is committed at the exact CLI-generated path and
temporary migration generation is removed. New assertions cover a fresh
snapshot read, empty registry, RPC authorization, and publication cooldown
(24 planned assertions). The previous formatting error is corrected in source.
Re-run all checks before claiming verified migration acceptance.

Persistent catalog mode is opt-in via server-only
`AI_PERSISTENT_CATALOG_ENABLED=true`. The dedicated internal POST route
`/api/internal/ai/catalog/refresh` requires a separately configured
`AI_CATALOG_REFRESH_SECRET` of at least 32 characters. Generate and keep it
in the approved secret store; do not put a value in source or send it to
browser clients. A trusted operator or future scheduler may call the route
with a Bearer header; do not expose the credential to untrusted CI or
configure a live scheduler before approval. The server obtains the fixed
public catalog itself; request bodies are not used. The RPC publishes one
atomic snapshot, serializes publication, and rejects a second refresh
within five minutes. The read RPC returns only public discovery metadata,
never account/evidence/reservation records.

Authenticated GET /api/ai/models now reads the registry when opted in and
returns 503 if the latest snapshot is missing or older than 15 minutes. It
does not silently fall back to live discovery. Default mode retains the
original live catalog route. Both modes report zero verified hosted-free
models and disable inference. Existing server-only service-role client is
used only after authorization. Two RPC declarations are added to the checked
in database type file as provisional interface declarations; Database CI
regenerates and typechecks the full schema, which remains to be reconciled
with the repository. No hosted mutation, credential change or scheduler
creation occurred. Full upstream response validation, retention, actual
account verification, concurrency acceptance and direct adapters are pending.

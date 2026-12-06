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

## Fourth implementation slice — direct Gemini and Groq discovery

Database CI run [47589159644](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47589159644)
passed migration replay, lint, 99 pgTAP assertions (75 existing + 24 registry),
generated database typechecking and cleanup on commit `08c5327`. Application CI
stopped on one catalog-test formatting warning. This slice simplifies that test
without removing any pricing cases.

Direct discovery adds separate normalized catalog contracts and fixed-origin
GET adapters for Gemini and Groq, using the existing catalog adapter interface
and bounded body reader. Gemini supports a bounded paginated list with
repeated-token rejection; Groq preserves reported model IDs and token limits
and excludes explicitly inactive records. Reported methods and limits are
metadata, not inferred modalities, commercial permissions or proof of free
access. No model is executable. Duplicate IDs are excluded, response and
runtime limits are bounded, credentials are sent only to the designated
provider header, redirects are rejected and errors are normalized.

Reviewed official documentation on 2026-12-06:

- [Gemini models API](https://ai.google.dev/api/models) and
  [API key security](https://ai.google.dev/gemini-api/docs/api-key).
- [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing): free access
  varies by model and free-tier content may be used for product improvement.
- [Groq models API](https://console.groq.com/docs/models),
  [rate limits](https://console.groq.com/docs/rate-limits) and
  [billing FAQs](https://console.groq.com/docs/billing-faqs): organization
  limits and plan status must be verified separately.

Only an explicitly opted-in trusted operator can call
`POST /api/internal/ai/catalog/direct?provider=gemini` or
`?provider=groq`. Keep `AI_DIRECT_DISCOVERY_ENABLED=false` by default.
The route requires the existing dedicated catalog refresh Bearer secret,
and loads only the selected provider key from approved server-side
configuration (`GOOGLE_GENERATIVE_AI_API_KEY` or `GROQ_API_KEY`).
No caller-supplied key, URL, prompt, generation parameter or tenant data is
accepted. Do not enable the flag or configure real keys without verifying
account tier, billing, terms, data handling and credential restrictions.
Do not send keys in chats, source or public CI.

Direct account catalogs remain operator-only and are not persisted in the
OpenRouter-specific registry or surfaced in the workspace catalog. That
separation is deliberate until multi-provider evidence, account/credential
binding and quota schema changes are reviewed. All direct entries remain
unknown, freeEligible=false, and verifiedHostedFree=0. No live provider
calls, credential setup, paid inference, new dependency or hosted migration
occurred. Mocked adapter/route tests must pass exact-head CI.

## Fifth implementation slice — bounded text stream decoding

Direct Gemini/Groq discovery already existed on commit `3da4203` when this
operation started; it was preserved rather than duplicated. The earlier
registry head passed migration replay, lint, 99 pgTAP assertions and
generated database typechecking. Direct-adapter Application CI flagged two
formatting files; correct the source and use a branch-scoped formatter
diagnostic to obtain the actual diff if it remains blocked. This diagnostic
does not weaken the original format gate, expose secrets, or commit changes
from a workflow. Retire it after the formatting failures are resolved.

The new `apps/web/src/server/ai/stream.ts` is a text-only decoder for a
supplied OpenAI-compatible SSE response. It handles fragmented UTF-8,
LF/CRLF/CR, keepalive comments, text deltas, normalized optional token
usage, bounded response/frame/event counts, a 30-second local deadline
and caller cancellation. It emits a finish only with both a supported
finish reason and a [DONE] terminator. Malformed, truncated, tool-call and
mid-stream error chunks fail with stable codes; no raw upstream error
details are returned. Reported nonzero/malformed cost fails the stream,
but this cannot undo a charge and missing cost never proves free access.

Reference: [OpenRouter streaming](https://learn.openrouter.ai/courses/first-request/stream-it)
and [Groq text generation](https://console.groq.com/docs/text-chat),
reviewed 2026-12-06. Gemini's distinct streaming format is not covered.

A standalone strict TypeScript compile and 14 synthetic stream scenarios
passed locally. Equivalent Vitest cases are committed. Exact-head full
CI remains required. The decoder accepts no URL, key, provider transport
or request payload. It is not connected to a user-facing inference route.
Provider cancellation support, credential/account binding, live free-only
evidence, durable usage reconciliation and direct-provider registry
persistence remain outstanding; no execution authorization is enabled.
Phase 04/05 browser acceptance also remains open. No provider request,
paid call, hosted data change, merge or deployment was performed.

## Sixth implementation slice — authenticated catalog preview

The owner reported verifying through Phase 05 and approved continued
development on 2026-12-06. This does not waive hosted acceptance or security
gates. The merged Phase 06 gateway exposes authenticated, paginated discovery
metadata. The Models navigation now opens a read-only catalog preview using
the existing GET /api/ai/models contract, without modifying that backend,
provider credentials, migrations or the independent Python migration branch.

The preview distinguishes discovered records, zero-price candidates and
verified hosted-free models. It validates the response against the existing
catalog schema and bounded pagination, requires inferenceEnabled=false and
zero verified hosted-free models, and fails closed on malformed or inconsistent
metadata. It provides loading, permission, empty, retry, filter and pagination
states. The user cannot select or execute a model, invoke a tool or submit a
prompt. Direct discovery remains operator-only. No catalog price is presented
as verified account eligibility.

Unit tests and a browser test with synthetic intercepted metadata cover
the preview. The browser test uses the real disposable login and checks
mobile overflow. No live provider or paid inference is required. Exact-head
CI is pending. Full Phase 07 model hub, live provider verification, durable
quota/usage enforcement and hosted Phase 04/05 release gates remain open.

# Phase 06 — Consolidated gateway candidate

Status: consolidated implementation candidate; NOT live execution or
Phase 06 completion. Owner requested all 6.1–6.12 remaining work together.
Base is the accepted migration head `bf0b83545083340b83a2ab034de5d299767ee3b8`,
which already reconciles retry #65, routing #67 and health #68 through #69.
Preserve existing work and PRs; no merge or deployment.

## Reconciliation and verified migration

PR #70 Database CI [47626453256](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47626453256)
passed all 177 pgTAP assertions, disposable concurrent health CAS, reconnect
and cooldown persistence, and generated-type parity. The CLI-generated
migration `20261206081022_phase06_provider_health_store.sql` is committed
using the same validated SQL blob. No temporary health staging is retained.
PR #70 Python CI failed only Docker packaging, not pytest or Ruff. Reuse
the newer migration branch allowlist and add the health-store and runtime
modules to both Docker COPY and allowlist, retaining dashboard.py.

## Requirement crosswalk

| Stage | Implementation in consolidated candidate | Remaining verification |
| --- | --- | --- |
| 6.1 | Existing Python contracts, discovery registry and bounded transport | Exact-head CI |
| 6.2 | Private Vault binding, verification metadata, rotation/revocation, audit and redacted resolver | Disposable Vault SQL tests; dedicated privileged broker and real credential provenance |
| 6.3 | OpenRouter discovery, persistent registry, explicit free-variant mock transport and reserve/claim/settle rehearsal | Verified upstream endpoint/price/account evidence and approved live dispatch |
| 6.4 | Gemini/Groq discovery, fixed-origin mock text transport, metadata persistence | Direct-provider account/credential/quota evidence and live free-only execution |
| 6.5 | Existing OpenRouter normalized rows plus metadata-only direct snapshots in the same snapshot table; operator publication, authenticated read, Python reader | Migration and CI, approved refresh scheduling |
| 6.6 | Existing strict-free deny policy; paid, trial and unknown models denied; no real network inference | Independently verified callable free models; production execution authorization |
| 6.7 | Existing durable quota lifecycle, retry/backoff and reconciliation | Real account/model/user quota dimensions and trusted recovery |
| 6.8 | Existing compatible deterministic routing, explicit selection and bounded fallback advice | Trusted candidate readers; no automatic replay after ambiguous dispatch |
| 6.9 | Existing OpenRouter/Groq/Gemini stream decoders; fixed mocked HTTP transport and cancellation | Approved real streaming endpoint and disconnect/worker recovery |
| 6.10 | Existing account circuit breaker and verified persistent health migration | Trusted live observations, review recovery and cross-worker reconciliation |
| 6.11 | Existing reservation ledger, scoped exact-decimal usage report and opt-in read API; redacted rehearsal result | SQL/HTTP CI and real telemetry/reconciliation provenance |
| 6.12 | Existing CI gates and new synthetic provider runtime, RLS, vault, catalog and usage tests | All exact-head CI and controlled live acceptance |

## Security and operation

Secrets remain in Supabase Vault, encrypted by the extension. Operators
create keys through the approved Vault interface, bind opaque secret IDs
with the private SQL lifecycle, independently verify credential/account
terms and set the appropriate evidence. Rotation and revocation disable
the account and invalidate current billing and credential verification;
old Vault bindings are not reused. Audit records contain opaque references,
not keys. No public function returns decrypted secrets; anon, authenticated
and Data API service_role cannot execute the private resolver. An isolated
privileged broker with independently reviewed grants and provenance is
still needed before any runtime use. Do not expose Vault or private schemas
in the Data API or update a bound Vault secret in place. Revoke old upstream
credentials using the provider's approved controls.

Use the existing operator-only direct catalog endpoint to refresh metadata.
When both AI_DIRECT_DISCOVERY_ENABLED and AI_PERSISTENT_CATALOG_ENABLED
are enabled, it publishes direct metadata via the service-only RPC. The
authenticated models route may select provider=gemini or provider=groq
and candidatesOnly=false. Direct records always have unknown eligibility;
no direct inference is enabled. No stale or paid fallback.
AI_GATEWAY_USAGE_ENABLED is default false and enables only an owner/admin
usage summary through the trusted backend. Usage is aggregated from the
existing ledger; token sums are strings to avoid loss of precision and
unknown cost is counted separately.

The Python runtime is explicitly a rehearsal: it accepts only
httpx.MockTransport, uses the actual provider stream decoders, and
exercises the existing strict-free planner and quota coordinator. It
cannot contact a provider. No production route is registered. A new
reservation and claim are required, duplicate/unknown outcomes stop,
and a complete reported-zero settlement is required before returning
synthetic output. Cancellation after claim is conservative, not a
refund. Never treat fixture evidence or a reservation as a live grant.
No real prompt, API key, provider call or payment occurred.

## Verification

Local Python 3.13.5, Pydantic 2.13.5, HTTPX 0.28.1, pytest 9.0.2:
41 new runtime cases plus 125 prior health/routing/store cases passed
(166 total). Exact existing source blob hashes were checked for provider
contracts, policy, routing, retry, health, storage, catalog JSON and
stream decoding. The new runtime and test blobs match tested hashes.
New direct-registry reader tests, web routes and SQL tests require CI.
No local Supabase CLI, Docker or PostgreSQL is available. Stage the
completion SQL under supabase/schema-drafts and let both disposable
Application and Database CI generate a CLI timestamped migration.
The database runner must pass migration replay, lint, pgTAP, integration,
generated-type parity and upload the generated SQL. The declarations for
new RPCs and direct_catalog are provisional until parity passes. Commit
that exact generated migration and retire the temporary staging steps
before considering this candidate mergeable.

Official references reviewed 2026-12-06: [Supabase Vault](https://supabase.com/docs/guides/database/vault),
[API grants and RLS](https://supabase.com/docs/guides/api/securing-your-api),
[OpenRouter free-model policy](https://openrouter.ai/collections/free-models),
[OpenRouter provider selection](https://learn.openrouter.ai/courses/control-routing/provider-selection),
[Gemini text API](https://ai.google.dev/api/generate-content),
[Groq API](https://console.groq.com/docs/api-reference).

## Non-negotiable release gates

Do not mark Phase 06 complete: actual account/endpoint billing safety,
per-model eligibility, credential broker, production transport, direct
quota support, recovery scheduling, trusted health and reconciliation,
provider-side free pricing enforcement and 200+ individually verified
hosted-free models remain unverified or incomplete. No paid or trial
fallback, hosted migration, deployment, secret provisioning or merge is
authorized. Phase 04/05 final acceptance is deferred until after Phase 21
implementation; automated security and regression testing continue.

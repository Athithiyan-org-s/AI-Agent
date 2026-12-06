# Phase 06 — Durable provider account health candidate

Status: RPC adapter and staged SQL implemented; local focused tests passed.
Disposable database validation and the final CLI-generated migration are
pending. No production store is activated.

## Baseline and scope

PR #68 at `294182949bc5a364797c3546ebb8b3054a4fd841` passed all five
triggered workflows: Application, Database and Python push, Python PR
and hosted runner verification. Stack this candidate on that exact
branch without changing Develop or the concurrent Python migration.
Phase 04/05 final acceptance remains deferred after Phase 21
implementation; automated security and regression checks are retained.

## Storage and credential binding

The service-only table is keyed by the existing free account ID. It
stores opaque credential references, timestamps, monotonic revisions,
failure counts, cooldowns and review latches, never secret values or
prompts. Enabled and forced RLS, explicit grants and SECURITY INVOKER
RPCs follow the existing provider registry pattern. See
[Data API security guidance](https://supabase.com/docs/guides/api/securing-your-api).

The read RPC returns one account-scoped snapshot or null. The write RPC
validates exact JSON fields and typed values, locks the existing account
before its health row, checks the current credential binding and revision,
and returns SAVED or CONFLICT. A trigger checks direct trusted writes
too: revisions cannot reset, stale observations cannot advance state,
account identity is immutable, and active cooldowns cannot shorten.
Credential rotation cannot discard an account-level block. Unknown reset
and credential/cost review latches cannot be cleared by this candidate,
even if the offline transition helper accepts a reviewed event; a
separately authorized and audited recovery operation is required.
The trusted service role receives no delete or truncate privilege.
This is not a secret vault, live credential verification or permission
to execute inference.

The Python RPCHealthStore implements the prior HealthStore protocol with
strict snapshot decoding, scope/revision validation and fixed RPC names.
It does not hold a service key or create a network client. The injected
privilege boundary remains to be wired in a separately reviewed runtime.
No public route or production writer is registered. Only synthetic
disposable database CI uses a service-role credential.

## Migration and verification

Local Supabase CLI, PostgreSQL and Docker are unavailable and package
downloads cannot be resolved. The SQL is staged at
`supabase/schema-drafts/phase06_provider_health_store.sql`. Database CI
creates the timestamped migration with the installed Supabase CLI in its
disposable checkout, replays migrations, lints, runs pgTAP and uploads the
generated migration and types. Commit the exact generated migration and
retire the temporary staging step after verification; do not merge an
unmaterialized schema draft. Checked-in type declarations are provisional
and the original generated-type parity check remains enforced.

Local Python 3.13.5, Pydantic 2.13.5 and pytest 9.0.2: 36 new adapter
tests plus 89 existing health/routing tests passed (125 total);
compilation passed. New code blobs match the tested files. SQL and
PostgREST were not executed locally. The candidate includes 24 pgTAP
checks and a guarded disposable integration script covering concurrent
initial compare-and-swap, subsequent update, reconnect and cooldown
persistence. The full database, Python and application workflows must
pass on the exact candidate.

## Remaining gates

After migration materialization and CI, reconcile with the advanced
Python migration branch and existing Phase 06 candidates. Trusted
event provenance, recovery authorization/audit, privileged runtime
transport, stale snapshot invalidation on write conflicts, cross-worker
failure reconciliation, credential vault integration and live free-only
provider access remain open. No hosted schema changes, live provider
requests, paid calls, merge or deployment were performed.

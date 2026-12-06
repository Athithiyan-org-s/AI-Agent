# Python-first architecture migration

Status: In Progress. Owner requested implementation of the polyglot target.
This is a stacked draft on PR #46, preserving all earlier Phase 04–06
changes. The separate agent runtime draft #27 and other open PRs are not
merged, overwritten or closed. Phase 04/05 and strict-free provider release
gates remain unchanged.

## Target boundaries

- Next.js/TypeScript: web UI and cookie-aware BFF, not the long-term domain
  execution engine.
- Python/FastAPI: core API and domain logic; Python workers own durable
  agent and workflow execution after their acceptance gates.
- Supabase/Postgres: authentication, authorization via RLS, persistent data
  and storage. Preserve SQL migrations, existing data and policies.
- Go: measured high-concurrency routing needs, not an immediate dependency.
- Rust: narrow native bridge and isolated secure execution where justified.
- C++/CUDA/PyTorch: optional local inference/training; no requirement for
  external API orchestration.
- Tauri, SwiftUI and Kotlin: later client development.

## First migration slice

The private core API exposes health, dependency readiness and a read-only
versioned profile endpoint. It verifies the end-user access token through
Supabase Auth before reading the authenticated user's profile using the
same token and public key. It does not use a service-role credential,
accept a caller-selected user ID, follow redirects or cache private data.
The existing profile response shape is preserved; mismatched user IDs and
malformed upstream data fail closed. The web route only forwards tokens to
a server-configured HTTPS origin (loopback HTTP is permitted for development).

Enable the bridge only after the Python service is running and tested.
Unset PYTHON_CORE_URL to restore the existing TypeScript GET route.
Profile writes, avatar operations, auth callbacks, workspace mutations,
invitations and all AI discovery/policy paths remain on their existing
implementations. Workspace reads now also have an opt-in Python path.
No provider calls, inference authorization, live database migrations,
paid services, deployments or production settings changes are included.

## Migration order and acceptance

1. Core service foundation and profile-read canary: implemented in draft;
   require passing Python and web CI and integrated disposable Auth/RLS tests.
2. Phase 04/05: reconcile existing acceptance PRs, verify live email and
   authenticated browser gates; port profile/workspace reads, then mutations
   and invitations with contract, concurrency, RLS and audit parity.
3. Phase 06–09: port provider catalog, registry, policy, strict-free quota,
   chat streaming and compare only after prerequisite verification. Never
   weaken existing fail-closed provider or entitlement checks.
4. Phase 10–14: bounded agents, tools/approval, memory, multi-agent execution
   and workflows with durable persistence and restart, cancellation, budget
   and authorization tests.
5. Phase 15–19: specialized workloads, optional local AI, integrations and
   governance; evaluate Go/Rust/Redis based on measurable requirements.
6. Phase 20–21: native clients, release hardening, recovery and operations.
   Deploy only after explicit approval and all applicable acceptance gates.

## Evidence and limitations

The local Python 3.13 test suite passed 18 tests using synthetic HTTP
responses. GitHub Actions adds clean dependency installation, dependency
consistency, compile and pytest checks. Three inherited Prettier-only
failures identified on PR #46 are corrected on this migration branch.
Full web, database, integrated end-to-end and live hosted acceptance must
still be checked on the exact new commit. A mock test is not proof of live
Supabase behavior.

Dependencies are pinned to the locally tested Linux Python 3.13 dependency
closure; clean index resolution remains a CI acceptance gate. No new
Supabase client dependency or service-role access is required. Hosting,
network isolation, gateway limits and durable worker selection remain
pending; do not expose the core API publicly before security review.

Supabase Auth token verification reference:
[JWT verification](https://supabase.com/docs/guides/auth/jwts).

## Second migration slice — workspace reads and database integration

The authenticated workspace listing now uses Python when PYTHON_CORE_URL is
set. It uses the same verified identity helper as the profile route, filters
active memberships for that identity, checks the embedded workspace ID,
rejects invalid/duplicate rows or incomplete exact counts, and preserves
the browser response contract. Lists above 1,000 rows fail explicitly;
pagination beyond this bound remains a follow-up. Unset the configuration
to restore both existing TypeScript read paths.

Thirteen workspace-domain tests passed in local Python 3.13. The additional
API and bridge tests and disposable two-user Supabase integration check
must pass on the exact new commit before declaring the read migration
verified. Database CI creates synthetic accounts only on its local
disposable runner and checks actual Auth, profile and membership RLS.
No service-role key is accepted by the application. The fixture-only key
is never used to query tenant data.

The preceding PR #47 head passed Python CI and ARM64 application checks.
Full X64 browser and database acceptance, live email and hosted browser
acceptance are still release gates. Do not merge or deploy.

## Third migration slice — bounded profile and organization writes

Draft PR #47 now includes Python profile updates and organization creation,
separately disabled by default through PYTHON_CORE_WRITES_ENABLED on both
services. Keep the server-side TypeScript BFF session checks and existing
database RLS, public RPC, private implementation, ownership and audit
triggers unchanged. Only allowlisted profile fields are sent upstream;
the authenticated identity is authoritative. Organization creation uses
the existing atomic RPC and preserves duplicate-slug handling. Writes
never retry or fall back after an ambiguous response.

The prior head 40bc5ee passed Python CI with 35 tests. Its ARM64 web job
failed formatting in the workspace route test; this slice simplifies the
test formatting. New Python and bridge tests, and expanded two-account
disposable database integration checks, require verification on this head.
The Python body limit is 64 KiB; request-size parity and full browser
acceptance remain follow-ups. Workspace settings, invitations, avatars,
provider migration and agent execution are not included in this slice.
No hosted schema change, deployment or merge is authorized.

## Consolidated foundation verification

PR #46 has merged into Develop at `71fe828dcb5271dd9019426c797380b1503a63bd`.
The post-merge Application and Database CI runs 47599876455 and 47599876434
passed. PR #47 now targets Develop directly. Its synchronized source head
`cc6acb2dab918172aa3f10bc07aab08f26133840` passed these hosted checks:

- [Application CI 47599931979](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47599931979):
  X64 and ARM64 validation, web suite 193 unit tests, 21 Playwright tests,
  formatting, lint, typecheck and build.
- [Database CI 47599931902](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47599931902):
  migration replay, lint, 99 pgTAP assertions, generated types/typecheck,
  disposable two-user Auth/RLS integration covering Python profile/workspace
  reads and writes, and local cleanup.
- [Python Core CI 47599931970](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47599931970):
  pinned dependencies, dependency consistency, compile and 59 pytest cases.
- Python PR check 47599936117 and hosted runner verification 47599936013
  also passed. Application and Database evidence above is push evidence;
  require fresh checks against the new Develop PR base on this docs update.

This verifies the bounded implementation under disposable CI conditions,
not live hosted acceptance. Browser-to-Python opt-in end-to-end parity,
request-size parity, live email/SMTP, hosted acceptance and strict-free
provider entitlement remain open. Python writes remain disabled by default;
no new executable provider, production deployment or hosted mutation is
approved. No code or workflow changed in this documentation update.

## Owner-approved development sequencing — 2026-12-06

Proceed with Phase 06 through Phase 21 implementation now. Preserve all
existing Phase 04 and 05 implementations, tests, open PRs and acceptance
evidence. Their remaining final acceptance work is deferred until after
Phase 21 implementation, not waived or marked complete.

Development PRs and automated verification may continue without waiting
for hosted/manual Phase 04/05 acceptance. Retain prerequisite security,
tenant isolation, regression and phase-specific tests throughout.
Development sequencing is not permission to merge or deploy. Before a
production release, complete outstanding Phase 04/05 acceptance and the
integrated Phase 21 release verification, subject to owner approval.

The above sequencing supersedes the earlier requirement to finish
Phase 04/05 final acceptance before migrating Phase 06–09. Reuse the
existing Python migration checkpoints and maintain the approved Python-first
architecture; no separate competing gateway is introduced.

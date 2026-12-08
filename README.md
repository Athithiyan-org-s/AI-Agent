# ThinkFrame

**Think beyond boundaries.**

Unified Python-first polyglot workspace for AI, agents, workflows, knowledge and tools.

[Product identity and logo](docs/product/THINKFRAME_BRAND.md). The existing
`AI-Agent` repository and technical identifiers are retained for compatibility.

## Vision

A modular AI workspace starting with Gemini BYOK and supporting chat, model comparison, autonomous agents, agent teams, workflows, research, coding, creative tools, knowledge and memory, integrations, and local AI.

## Status

Web foundation and incremental Python migration exist in development branches. Production acceptance remains pending.

## Principles

- Provider/model agnostic: use adapters and capability metadata, not provider-specific assumptions.
- Modular: features can be independently developed, tested, and extended.
- Approval-controlled autonomy: sensitive or high-impact actions require human approval.
- Privacy and tenant isolation: user, workspace, and organization data must be protected.
- Honest capability reporting: unavailable models, integrations, or features must be clearly identified.
- Incremental delivery: each phase must be implemented, tested, and verified before being marked complete.

## Start Here

- [Architecture](docs/architecture/overview.md)
- [Mandatory Technology Stack](docs/architecture/TECH_STACK_FINAL.md)
- [Roadmap](docs/ROADMAP.md)
- [Database Plan](docs/architecture/database-plan.md)
- [Security](docs/security.md)
- [Provider Strategy](docs/ai/provider-strategy.md)
- [Prompt Library](docs/prompts/README.md)

## Backend

Supabase is the primary platform for PostgreSQL, Auth, Storage, Realtime, RLS, and pgvector. Long-running agent and workflow execution should use dedicated worker/runtime services where appropriate.

## Current State

The final stack is owner-approved. PR #49 tracks Python migration; PR #81 reconciles branding and binding stack documentation.
**Status:** Phase 03 hosted database foundation is complete. Phase 04 authentication and workspace management is **partially complete**: implementation, hosted database hardening, automated application checks, and database CI have passed. Live hosted Auth/SMTP and Resend email acceptance remain outstanding. The Vercel deployment step is intentionally deferred for a later deployment pass. Phase 05 production-readiness work is **in progress**; authenticated responsive viewport and automated accessibility/contrast verification, plus a passing acceptance CI run on the latest remediation, remain outstanding. The platform is not production-ready.

## Roadmap

The complete phased plan, statuses, exit criteria, acceptance gates and architecture direction are maintained in **[docs/ROADMAP.md](docs/ROADMAP.md)**.

Upcoming milestone: Phase 06 — Gemini-only provider gateway with user-provided keys, Python policy, streaming, quota and secure credential lifecycle. Phase 10 is the agent runtime.

## Stack

Mandatory final target: [TECH_STACK_FINAL.md](docs/architecture/TECH_STACK_FINAL.md) and [ADR-008](docs/architecture/adr/ADR-008-mandatory-polyglot-stack.md). Next.js/React/TypeScript web, Python/FastAPI core, Go/gRPC ingress, Rust sandbox, Python/LangGraph orchestration, PyTorch/Transformers/llama.cpp/C++/CUDA, Supabase/PostgreSQL/pgvector, Python/Go/Redis workers, Tauri/SwiftUI/Jetpack Compose clients and Docker/Terraform/GitHub Actions. Delivery is staged, not a claim of current implementation.

## Hosted Supabase foundation

Connected project `imcxwffahbtprubnpzur` (Seoul, PostgreSQL 17.12) is ACTIVE_HEALTHY. Hosted migrations 001–014 are recorded. All six public application tables have row-level security enabled and forced. Read-only verification confirmed the hardened invitation/organization RPC boundary: public wrappers are SECURITY INVOKER, privileged implementations are in the non-REST-exposed private schema, function search paths are empty, anonymous execute is denied, and authenticated execute is granted only to the intended functions.

The hosted security and health advisors currently report zero findings. Three informational unused-index notices remain; no indexes were removed based only on sparse usage statistics. Hosted synthetic invitation expiry/acceptance checks were transaction-scoped and rolled back. The hosted application tables were empty at the latest read-only verification.

See [Phase 03 hosted report](docs/PHASE03_HOSTED_IMPLEMENTATION.md) and [Phase 04 hosted implementation report](docs/PHASE04_HOSTED_IMPLEMENTATION.md).

## Phase 04 application foundation

The web app includes signup/sign-in, email-verification callback and resend, password recovery/reset, profile/avatar routes, personal and organization workspaces, membership roles, workspace settings, audit history, and invitation creation/list/revoke/resend/accept/reject.

Invitation tokens are stored as digests, resend rotates tokens, expiry is persisted, the database enforces a resend cooldown, and production invitation creation fails closed when HTTPS app origin or Resend delivery configuration is missing.

Application CI passed on code snapshot `6f28473`: formatting, lint, TypeScript, 38 unit tests, production build, Chromium installation, and 5 Playwright browser smoke tests. Database CI passed on the same snapshot: migration replay, database lint, pgTAP security tests, generated TypeScript types, and application/generated-type checking. See the Phase 04 report for run links and scope.

## Deferred live acceptance

Real hosted signup confirmation, Auth SMTP delivery, password-recovery email, Resend invitation delivery, and live account-to-account invitation journeys have not been run. They require a deployed HTTPS app, hosted Supabase Auth configuration, separate Auth SMTP and Resend sender configuration, and controlled test inboxes.

Vercel deployment is deferred by the owner and will be revisited during the final hosting/deployment stage. No Vercel project or application deployment was created. The owner explicitly approved a sequencing exception: Phase 05 shell development proceeds while Phase 04 external acceptance remains outstanding. Phase 04 stays partially complete; Phase 05 is tracked independently and remains partially complete. On remediation commit `5cdbe84`, formatting, lint, type-check, 61 unit tests, production build, and 6 Playwright smoke tests passed; database CI passed. Authenticated responsive viewport and automated accessibility/contrast verification remain outstanding. See [Phase 05 implementation report](docs/PHASE05_IMPLEMENTATION.md).

## Development

Local CLI/Docker is optional. GitHub Actions validates application and database changes using disposable CI services. CI does not deploy the web app or configure hosted Auth/email settings.

Phase 05 CI first validated the disposable Supabase/test-user setup, then stopped on a Prettier parse error in the accessibility test before executing tests. Fixed in `f1f4b0a80bcd405d18732371861d6005e6eb3f91`; acceptance CI is pending.

CI security refinement: local Supabase startup output is suppressed to avoid printing generated service keys, and the ephemeral anon/service keys and generated E2E password are masked in GitHub Actions logs. No secrets are committed.

## Authenticated E2E remediation update

The first full CI browser execution exposed a real public-environment bundling defect: the client helper passed the complete `process.env` object to validation, preventing Next.js from statically replacing `NEXT_PUBLIC_*` variables in the client bundle. The authenticated browser therefore displayed a missing Supabase configuration alert and all login-dependent scenarios failed before authentication. Fixed in `env.ts` by referencing each public variable directly, with a regression unit test. Re-run CI on the fix commit is required before acceptance. Responsive and axe tests did not reach their intended authenticated states in the failed run; no responsive/accessibility pass is claimed.

## Python-first architecture transition

Python/FastAPI is the target backend and agent runtime; the existing
Next.js/TypeScript application remains active. An opt-in private core API
starts the incremental migration without replacing Supabase or changing
hosted data. See the [core API](apps/core-api/README.md) and
[architecture migration](docs/architecture/PYTHON_FIRST_MIGRATION.md).
Existing phase acceptance and deployment restrictions remain in force.

For the isolated Python migration, see the [repository audit and phase matrix](docs/migration/REPOSITORY_AUDIT.md),
[private API setup and rollback controls](apps/core-api/README.md), and
[service boundaries decision](docs/architecture/adr/ADR-007-python-core-boundaries.md).

## Python-first local application startup (ADR-010)

The native launcher is the recommended Python backend development entry
point. From the repository root, use the Python environment containing
`apps/core-api/requirements-web.txt`. Supply the existing local Supabase
public connection variables in the shell; do not supply a service-role key
as the public key. No hosted resources are modified.

- `python scripts/start_thinkframe.py`: Python core and Python web.
- `python scripts/start_thinkframe.py --client next`: retain the interactive
  Next.js client while routing migrated reads to the Python core. Install the
  existing frontend dependencies first. Put configuration in the parent
  environment, not in Next.js local dotenv files.
- Add `--enable-workspace-writes` to explicitly opt into Python-backed
  profile, workspace, membership and avatar mutations on local data.
- Add `--enable-invitations` with writes to use local manual links only.
- Add `--semantic` with the existing locally provisioned model revision,
  model directory and separate knowledge-worker credential. The embedding
  service and durable worker are started and supervised by the launcher.
- Add `--maintenance` to start a private maintenance listener with its own
  credential and explicitly configured operator operations. Starting it
  does not execute a maintenance job.

The launcher constructs separate allowlisted process environments and
never forwards the entire parent environment. Worker/service-role
credentials are not provided to the regular web or core. Existing
encrypted session persistence variables are forwarded only to Python web.
Model downloads are disabled. Synthetic execution, live Gemini inference,
and legacy multi-provider discovery remain disabled in this local launcher.
The old `pnpm dev` command is retained for rollback and existing clients;
`pnpm dev:python` and `pnpm dev:python:client` are additive aliases (use the
activated Python environment).

This is an implementation checkpoint, not production or feature-parity
acceptance. Runtime startup probes are application lifecycle behavior;
none were executed while making this migration change. No tests, builds,
manual CI checks, hosted calls, model downloads or job invocations were
performed.

## Default local runtime: Python-first

The root `pnpm dev` command now starts the retained interactive client
on port 3000 and Python/FastAPI backend on port 8000. The standalone
Python web remains available on port 8010. Activate the Python
environment containing `apps/core-api/requirements-web.txt`, install the
existing frontend dependencies, and provide the local Supabase public
URL and anon/publishable key in the parent environment. The launcher
rejects Next.js local dotenv files that could reintroduce privileged
secrets; do not commit secrets.

The default local profile enables the migrated workspace, profile,
avatar, activity, usage and invitation adapters, including local
mutations with manual invitation links. Readiness and the one-hour
signed avatar preview now delegate to Python when a core is configured.
Existing browser response shapes are preserved. No failed mutation
automatically retries through legacy code.

Gemini-only mode is selected; no additional providers or live inference
are enabled. To use the existing Gemini credential management broker,
pass `--gemini-connection` with the dedicated server-only
`AI_GEMINI_BYOK_DSN` and `AI_GEMINI_MODEL_ID` configuration. The broker
must be provisioned for the selected Auth/database environment.
`--semantic` and `--maintenance` remain explicitly configured services.

The former root development command is retained as `pnpm dev:legacy`.
`pnpm dev:python` still starts the standalone Python frontend.
The default cutover concerns local development, not hosted deployment.
No services, tests, builds, manual CI checks, database mutations or
provider requests were executed while implementing this change.

The optional native hosted Gemini profile is documented in
[the Python runtime guide](apps/core-api/README.md#explicit-hosted-gemini-native-runtime).
It is separate from the default local Python runtime, requires the
existing owner-approved free-only configuration, and starts no hosted
service unless explicitly selected by the operator.


## Python-first migration branch

The functional migration branch is tracked by [PR #87](https://github.com/Athithiyan-org-s/ThinkFrame/pull/87).
Use the existing `pnpm dev` Python-primary launcher, or `pnpm dev:python`
for the standalone Python web. `pnpm dev:legacy` is the explicit compatibility
launcher. See the [Python core instructions](apps/core-api/README.md)
for local, hosted HTTPS, and separately authorized Gemini runtime profiles,
and [distributed web sessions](infra/session-store/README.md) for the optional
encrypted multi-host session backend.

The source migration retains the approved interactive TypeScript client,
generated contracts, and rollback paths. It is not a zero-TypeScript
rewrite, production deployment, or verification claim. Hosted setup,
free-only accounting evidence, and existing acceptance gates remain separate.

# Local migration verification

Branch: develop-python-first-polyglot. The source baseline, inherited CI links,
phase status and remaining workstreams are in [the audit](REPOSITORY_AUDIT.md).
This report covers local implementation through 079958b plus documentation
and a restrictive Docker build context in the reporting commit.

| Check                                                                                       | Local result                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Python 3.13.5, pinned requirements, uv pip check                                            | 21 dependencies compatible                                                                                                                                                                      |
| Python compilation, Ruff 0.12.12, python -m pytest -q                                       | Passed, 62 tests including OpenAPI drift and the shared profile fixture                                                                                                                         |
| Uvicorn process smoke                                                                       | Version endpoint returned 200 over loopback with request ID. SIGTERM completed graceful shutdown.                                                                                               |
| pnpm 10.22.0 frozen install, format, lint and typecheck                                     | Passed. Install reported ignored esbuild and sharp lifecycle scripts.                                                                                                                           |
| pnpm test                                                                                   | 201 passed across web, contracts, shared and UI. Reproduced a scheduling-dependent avatar test before synchronizing both staged uploads.                                                        |
| pnpm build                                                                                  | Production build passed with synthetic local URL and placeholder public key.                                                                                                                    |
| Playwright, public landing page                                                             | Passed against production Next.js on loopback using the pinned Chromium shell and an isolated DejaVu fontconfig. The default environment selected a webfont and produced a zero-height heading. |
| Disposable Supabase cleanup guard                                                           | Shell regression passed, including refusal outside hosted runners.                                                                                                                              |
| Container, authenticated E2E, migration replay, pgTAP, generated types, two-tenant Auth/RLS | Current local environment lacks Docker for the disposable stack. Required again in hosted CI.                                                                                                   |

No live provider calls, hosted Supabase writes or production deployment.
No schema changes or removals in the local commits. The public web routes
retain their existing contracts. New dependencies installed for local checks
are outside the project. Ruff is pinned in CI. Performance comparisons,
provider parity, worker recovery, full security validation and review remain
open. Reconcile with Develop and run hosted checks before requesting merge.

The new public branch push was blocked by automatic approval review. The
existing #47 remains the source draft; the requested migration draft into
Develop awaits publication approval.

## Publication and dependency follow-up

Draft [PR #49](https://github.com/Athithiyan-org-s/AI-Agent/pull/49) published
checkpoint 5ec5b03, whose tree equals local a9c17c6. The pinned Python audit
found 16 advisories across anyio, certifi, pytest and Starlette. The updated
pins also move FastAPI to a release compatible with the fixed Starlette.
A fresh Python 3.13 environment passed all 62 tests, including OpenAPI
drift detection. pip-audit reported zero known findings in the new 22-package
closure. The TestClient emits an httpx deprecation warning. Re-run hosted
Auth/RLS and container verification before accepting the dependency update.

The checkpoint web lockfile matches Develop. pnpm audit reported 7 critical,
23 high, 26 moderate and 3 low findings. These are dependency advisories.
Application-specific reachability and upgrade verification are separate gates.

## Auth and API contract parity

All four migrated operations now exercise shared wire fixtures in the Python
API and TypeScript bridge tests. Application CI additionally reruns the
authenticated workspace creation and switching journey with the private
Python backend running and its write switch enabled. The workflow requires a
201 in the core service request log. This detects a successful legacy
fallback that a browser-only assertion could miss. The original browser and
two-user database suites still run. This check uses disposable fixtures.

## Web dependency remediation

The audited lockfile updates the Next.js 15 patch, Playwright, Vitest,
Turborepo, PostCSS, Sharp and Zod. Next-specific dependency overrides cover
its nested PostCSS and image processing dependencies. The catalog pricing
record explicitly accepts string keys under Zod 4. The refreshed lockfile
returned zero pnpm audit findings. Application CI audits the locked web
tree, and Python Core CI audits the pinned Python closure independently.

## Python provider gateway checkpoint

Checkpoint 02 is integrated at `0be496fe6122b858021f48f8299583f5e351db94`
with all four exact-head hosted workflows green, including the 16 dedicated
web-to-core discovery acceptance tests. See the
[checkpoint 03 candidate report](CHECKPOINT03_PROVIDER_GATEWAY.md) for follow-up status.
Checkpoint 03 adds provider-neutral contracts, a common discovery registry,
bounded text stream decoding and synthetic-only offline inference tests.
This is not a live execution grant or Phase 06 acceptance. Phase 04 hosted
Auth/email acceptance and Phase 05 release requirements remain open.

## Strict-free quota lifecycle candidate

Checkpoint 03 passed all four exact-head hosted workflows at `4a3b286f`.
Checkpoint 04 extends the existing PostgreSQL reservation lifecycle and
adds a fail-closed Python policy boundary. See the
[checkpoint 04 report](CHECKPOINT04_EXECUTION_POLICY.md) for implementation and verification status.
No live inference is authorized; durable recovery scheduling and verified
credential provenance remain separate acceptance gates.

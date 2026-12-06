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

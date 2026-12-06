# Checkpoint 05: backend ownership and read parity

Candidate slice, 2026-12-06. Reuse the existing FastAPI service and
PostgreSQL authorization. Do not migrate browser sessions, cookies,
frontend rendering or SQL invariants merely to change the language mix.

## Ownership matrix

| Backend operation                       | Current owner                               | Target owner                                | Reason / dependency                                                    | Verification gate                            |
| --------------------------------------- | ------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| Profile / account preferences           | Python bridge + TS session                  | Python domain; Next.js forms/Auth           | Existing read/write contract; PR #53 avatar and account UI independent | Existing Auth/RLS and account acceptance     |
| Workspace list / create                 | Python bridge + SQL                         | Python domain + existing RPC                | Already migrated; retain rollback                                      | Existing browser and mutation parity         |
| Workspace detail / organization read    | TypeScript + RLS                            | Python read service                         | Shared detail contract; RLS remains authoritative                      | New contract, HTTP/browser and tenant tests  |
| Membership list / role evaluation       | TypeScript + RLS                            | Python owner/admin read service             | Shared role checks; no policy duplication                              | New role/tenant and count-completeness tests |
| Workspace settings mutation             | TypeScript + SQL RPC                        | Python orchestration + existing RPC         | Preserve atomic name/slug and owner/admin rules                        | Mutation idempotency and real RLS tests      |
| Membership role/removal                 | TypeScript + RLS triggers                   | Python orchestration + existing SQL         | Preserve protected owners and admin restrictions                       | Negative policy and mutation tests           |
| Organization services                   | Mixed Python/TypeScript + SQL               | Python domain + SQL                         | Create migrated; detail candidate; remaining settings pending          | Contract and two-tenant acceptance           |
| Audit / activity retrieval              | TypeScript + SQL                            | Python query service                        | Retain immutable audit and tenant predicates                           | Scope, pagination and event fixtures         |
| Dashboard data services                 | TypeScript server pages                     | Python domain; Next.js rendering            | Keep UI changes in PR #53 independent                                  | Dashboard contract and browser regression    |
| Provider registry / Model Hub           | TypeScript registry + SQL; Python discovery | Python orchestration + trusted RPC boundary | PR #50 preview independent; registry privilege must remain scoped      | Freshness, filters, pagination, no inference |
| Usage accounting                        | PostgreSQL + Python quota candidate         | PostgreSQL authority; Python coordination   | PR #55 lifecycle; production receipt verification pending              | Concurrent reservation and durable recovery  |
| Invitations / avatar / active workspace | Next.js + Auth/Storage/SQL                  | Keep BFF/SQL; migrate domain selectively    | PR #53 lifecycle; cookies and Storage remain web-owned                 | Live email and rollback gates                |

## First implementation slice

Add private workspace detail and member-list reads to the existing
`workspaces.py` module and FastAPI application. Preserve the public
response keys and existing 404/403/500 domain errors. Unexpected or
inconsistent upstream data fails closed. The member list checks the
caller is an active owner/admin, validates all returned workspace
identities, rejects duplicates and incomplete lists, and checks the
returned actor still has an active owner/admin role.

No new credentials, schema, grants, dependencies or execution endpoint.
Only the caller's verified Supabase token and existing public key reach
the Data API. The list is bounded to 1000 records; larger or truncated
results fail rather than silently returning incomplete membership data.

## Acceptance and rollback

- Shared fixture: `packages/contracts/fixtures/workspace-reads.json`.
- Python route and negative authorization tests exercise injected transport.
- TypeScript bridge tests exercise real route handlers, explicit rollback,
  identity mismatches, errors and no silent fallback.
- Disposable database integration tests exercise two real caller tokens.
- Browser parity tests run against both web paths; CI requires private
  route-template success logs to prove Python handling.
- OpenAPI drift, Python, application, database and runner CI must pass on
  the exact candidate head before integration.

Enable `PYTHON_WORKSPACE_READS_ENABLED=true` on both private core and web
only after acceptance. Set the private web `PYTHON_CORE_URL`; a failed or
misconfigured enabled bridge never retries through legacy TypeScript.
To roll back, disable the flag on the web, then on the core, and restart
the services. Existing profile/list/write switches are unchanged.

Parallel PR #53 foundation and PR #50 model preview are not merged here.
Checkpoints 03 and 04 are integrated into the migration branch. The
accepted execution-policy head is `0027955941129a743cfcde12c9b734268aee6707`;
its live-execution gates remain closed. Workspace settings writes, invitations, member
mutations, audit, dashboard, registry, chat, agent runtime and durable
workers require subsequent implementation slices. Phase 04 hosted
email/auth and Phase 05 release gates remain open.

## Reconciliation candidate: Develop foundation

The prior exact-head candidate `45419aa8fc732ff8186f8a9a8d7d2ca0a6f32cc4`
passed all four workflows, including 289 Python tests, real disposable
Auth/RLS and browser bridge evidence:

- [Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47614349912)
- [Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47614349846)
- [Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47614349861)
- [Runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47614349899)

Merge Develop `e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd` into this candidate
without rewriting either history. PR #53's avatar lifecycle, help, shell,
workspace forms, generated types and acceptance tests are preserved. The
three overlapping files are resolved by retaining both environment flag
sets, both CI test paths and the deterministic avatar race barrier with
the durable reservation/cleanup tests. Avatar migration 20261206050149
precedes quota lifecycle 20261206051900 during disposable replay.
The combined head requires all four exact-head checks again. No hosted
migration, deployment or Python cutover is approved.

## Subsequent workspace mutation slice

See [workspace mutation parity](WORKSPACE_MUTATIONS.md) for the next
candidate, using the existing RPC, RLS and protected-owner guards. It is
independent of Model Hub execution and remains default-off pending CI.

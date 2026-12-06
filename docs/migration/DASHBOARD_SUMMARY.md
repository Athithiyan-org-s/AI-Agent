# Dashboard summary domain candidate

Stacked on the combined workspace activity and generated-type candidate.
This is a Python domain slice, not a completed dashboard cutover.

| Responsibility | Owner / boundary |
| --- | --- |
| Active workspace cookie and session | Next.js BFF, unchanged |
| Workspace and organization summary | Python, verified caller JWT and existing RLS |
| Active member count | Python, owner/admin only, exact count with one projected row |
| Recent activity | Existing Python activity service, owner/admin only, at most ten events |
| Membership, constraints and authorization | PostgreSQL and existing RLS |
| Model catalog and usage | Pending scoped integration; no invented statistics |

The domain takes an explicit workspace UUID or no selection. A missing
selection reports visible workspace count without choosing another tenant.
A foreign selection is denied. Null workspace relations do not count as
visible. Non-administrators receive null for restricted statistics, not
zero. A known empty activity page is distinct from unavailable activity.
The service uses the existing caller-scoped workspace and activity readers.
It rechecks authorization before returning data. This is not a transactional
snapshot. No new grants, SQL, credentials, dependencies or production actions.

Acceptance: synthetic transport tests and the existing disposable two-account
database integration check, exact-head Python/application/database/runner CI.
The tests exercise real helper functions, bounded queries, empty data,
authorization, foreign selections, count integrity and stale roles.
The private API, generated OpenAPI contract, TypeScript fixture/bridge,
dashboard rendering, loading/error states and browser acceptance remain
next steps. No new route is registered and the current dashboard is unchanged.
Rollback is to omit the not-yet-integrated candidate; no schema or data changes.

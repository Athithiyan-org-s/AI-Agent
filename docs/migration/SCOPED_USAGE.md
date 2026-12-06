# Scoped usage accounting candidate

The existing durable quota lifecycle remains authoritative. This slice adds
a bounded caller-scoped reporting projection, not new execution permission.

The private SQL helper checks auth.uid() and current owner/admin membership,
then returns only reservation lifecycle counts and minimized history for
one workspace. A public SECURITY INVOKER RPC delegates to the non-exposed
private helper. Existing service-only table grants and forced RLS are
unchanged. Organization scope must match the selected workspace's
organization. The existing one-workspace-per-organization constraint stays.

Counts describe the current lifecycle states of reservations created in
the requested time window, not historical transition counts. The time
window is at most 31 days and the exact cohort at most 10,000 records.
Larger cohorts require a narrower range. A stable timestamp/UUID keyset
bounds history to 100 rows per page. Only settled records contribute
token totals. Decimal strings preserve exact values beyond the JS safe
integer range. Unknown costs and ambiguous, expired, cancelled or claimed
records are not treated as completed inference. No account-wide quota or
credential reference is disclosed; workspace quota limit is explicitly null
because the existing schema contains no tenant allocation.

The Python domain uses caller JWT headers and rechecks current membership
before and after the fixed RPC. It validates scope, count consistency,
history ordering, token totals, cursor and unknown-cost semantics, and
bounds the response body. It introduces no live provider calls. Unit and
pgTAP tests use only synthetic fixtures. The private API exposes a default-off GET /v1/workspaces/{workspace_id}/usage
with explicit time and optional organization scope. Its OpenAPI contract and
mock-transport route tests are included. BFF and dashboard wiring remain
outstanding; this is not a completed or accepted application slice.

The local environment lacks Supabase CLI/Docker and cannot install the
CLI from the public npm registry. The temporary branch-only hosted CI
step runs supabase migration new on a disposable runner, materializes the
reviewed SQL candidate and runs the unchanged migration/lint/pgTAP/type
parity checks. The generated migration filename must be recovered and
committed, the temporary step and staging source removed, and all checks
rerun before integration. The TypeScript RPC declaration is a candidate
projection, not accepted generated parity until the hosted check passes.
No hosted database changes or production cutover are authorized.

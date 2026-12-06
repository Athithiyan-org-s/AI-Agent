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

The permanent migration is the exact disposable Supabase CLI output:
`supabase/migrations/20261206083038_scoped_usage_accounting.sql`.
Database CI run [47628132855](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47628132855)
at head `16a1289236d1647192f87282d7c975e3a86fed73` reports 183
passing pgTAP assertions, including the new scoped usage suite, and
generated-type parity. Artifact 15978706994 was downloaded and its
archive SHA-256 verified as
`e8f40a15be15c9ccde31e56be5fd5dbc8086d92cb37b66839bd2de316c89fba0`.
The SQL and generated TypeScript blob IDs match the previously published
staging and type files byte-for-byte:
`1210b2a39b41e1f6686f3c9c45cba8c77bdfc64d` and
`34c3f29f3450458fd1e27a89b04a0e78128f9524` respectively.
The permanent migration reuses the verified SQL blob and removes the
temporary staging source and branch-only workflow steps. Fresh CI must
replay the committed migration and reverify generated types. BFF, UI,
actual disposable usage HTTP coverage and reconciliation with #66 remain
outstanding. No local Docker, Supabase CLI or hosted database execution
was performed for this recovery. No production cutover is authorized.

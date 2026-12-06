# ADR-007 Python core, contracts and durable execution

The migration uses a modular FastAPI application in apps/core-api. A second
backend package would duplicate the service and its Auth/RLS integration.
Next.js continues to own browser sessions and response compatibility. SQL
migrations remain the only schema authority. FastAPI emits an offline OpenAPI
description. Both language suites exercise the same synthetic profile contract.

ADR-002 and ADR-004 describe the Python core and runtime. This decision
supersedes the TypeScript worker selection in ADR-005 for new execution work.
Preserve its requirements for idempotency, durable state and reauthorization.
The durable queue implementation is deferred until a worker needs leases,
atomic claiming, cancellation, bounded retries and restart recovery. Compare
those properties on a disposable database before selecting a queue. A worker
must resume from PostgreSQL and recheck tenant membership and approval before
a side effect. Multi-agent scheduling depends on those same primitives.

Start with the existing ingress. Consider Go after measuring a concurrency
bottleneck. Consider a separate Rust execution service only with an audited
isolation boundary and verified identity, resource, network and filesystem
restrictions. Python, C++ and optional CUDA inference belong outside the core
environment in Phase 17. Native clients in Phase 20 consume versioned APIs.
Compare latency, resource usage and operational costs with the current
implementation before extracting any service.

Roll back individual routes through the server-side bridge controls in
apps/core-api/README.md. Approval, quota and audit records must survive a
rollback. Browser, database and Python CI on the migration commit gate each
cutover. A schema change also needs a consumer fixture and a compatibility
window before removing an existing field or route.

## Python provider gateway checkpoint

Checkpoint 02 is integrated at `0be496fe6122b858021f48f8299583f5e351db94`
with all four exact-head hosted workflows green, including the 16 dedicated
web-to-core discovery acceptance tests. See the
[checkpoint 03 candidate report](../../migration/CHECKPOINT03_PROVIDER_GATEWAY.md) for follow-up status.
Checkpoint 03 adds provider-neutral contracts, a common discovery registry,
bounded text stream decoding and synthetic-only offline inference tests.
This is not a live execution grant or Phase 06 acceptance. Phase 04 hosted
Auth/email acceptance and Phase 05 release requirements remain open.

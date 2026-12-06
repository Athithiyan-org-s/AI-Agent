# Model Hub — caller-authorized registry integration

The existing Python ModelHub domain and operator-published registry are
the only metadata sources. With PYTHON_MODEL_HUB_ENABLED true on both
services, the authenticated Next.js /api/ai/models route forwards the
caller JWT to /v1/models or /v1/models/detail. A narrow invoker RPC
calls a private definer helper which checks current confirmation and
active workspace membership. No service-role credential, raw registry
table, credential broker or provider discovery is used for these reads.

Provider, search, input/output modalities, candidate flag and bounded
pagination are validated. Direct provider capabilities are not invented.
Snapshots older than 15 minutes, invalid payloads and unavailable sources
fail closed. Details are bound to the exact provider and model identity.
The frontend displays unknown availability, verified-free count of zero,
and explicitly disabled execution. Metadata is never authorization.

Rollback: disable PYTHON_MODEL_HUB_ENABLED on both services and restart
them; the previous read-only preview is restored. Do not automatically
fall back on enabled-route failures. Keep AI discovery/production
execution switches unchanged. The additive RPC can remain unused.

Acceptance requires the permanent CLI-generated migration (retire the
temporary branch-only generation step), full database type regeneration
and exact OpenAPI parity, pinned formatting, unit/contract tests, actual
disposable loopback registry integration, and authenticated browser
journeys with core route evidence. Until all four exact-head gates pass,
this is not accepted or production-ready.

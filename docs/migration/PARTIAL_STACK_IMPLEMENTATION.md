# Partial-stack implementation, increment 1

2026-12-08 — Implementation only, S3-02/S3-03/S8-01.

- Go gateway: expand authenticated, read-only forwarding to dashboard, workspace activity/usage, organization activity, Gemini connection status and Model Hub preferences. Bound query length and allowed fields, reject duplicate/control-character parameters, preserve caller identity and existing upstream deadlines. No writes, public ingress or inference.
- Docker: add a non-root, multi-stage Go gateway image and a local Compose profile for the existing Python core, Python web and Go gateway. Core and gateway stay on shared loopback; only the Python web port is published on host loopback. No service-role or runtime credential is passed to these containers. Existing Python images are reused.

For local development with an authorized HTTPS Supabase URL and publishable key, configure SUPABASE_URL and SUPABASE_PUBLIC_KEY in the shell, then use `docker compose up --build`. Open http://127.0.0.1:8010. Use the native launcher for loopback-only host Supabase unless a supported container networking configuration is separately established. The gateway remains private and is not the browser's active ingress. Existing flags stay default off. This is a source-only candidate; images were not built or started.

Acceptance scope: preserve current read paths and caller authorization; support the listed new read routes; run the three local components without exposing core or gateway. Not verified. gRPC, TLS/service identity, streaming and production gateway activation remain outstanding. Maintenance/worker/Redis/Rust/GPU containers and production orchestration remain outstanding. Existing CI workflows and tests are unchanged; no manual verification is part of this implementation.

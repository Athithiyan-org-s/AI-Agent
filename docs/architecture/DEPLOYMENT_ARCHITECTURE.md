# Deployment Architecture

Status: Proposed.

Environments: isolated development/staging/production app secrets and Supabase projects. No production data in dev. Promote reviewed migrations.

```mermaid
flowchart TD
 Dev[Developer] --> CI[GitHub Actions]
 CI --> Preview[PR preview]
 CI --> Stage[Staging]
 Stage --> Gate[Release approval]
 Gate --> Prod[Production]
 Web[Next.js web/BFF] --> DB[(Supabase Postgres)]
 Web --> Auth[Supabase Auth]
 Web --> Storage[Private Storage]
 Web --> RT[Realtime]
 Web --> Worker[Trigger.dev]
 Worker --> DB
 Worker --> Storage
 Web --> Obs[Logs/traces/metrics/errors]
 Worker --> Obs
```

Web host: Vercel candidate for Next previews/streaming; validate region, function duration, stream, bandwidth and price. Keep container path; avoid vendor-specific domain code. Worker: Trigger.dev initially, self-host feasibility documented. Supabase managed and environment-separated. Observability OpenTelemetry-compatible, Sentry candidate, redacted structured logs.

CI in Phase 02: frozen pnpm install, format, lint, typecheck, tests, build, migration validation, pgTAP/RLS, provider contracts, secret/dependency/code scan, E2E and artifacts. Preserve existing runner-smoke workflow. PR preview; staging; production approval and rollback.

Secrets: platform secret store, separate per environment. Publishable Supabase key only with RLS/minimal grants. Provider, encryption, OAuth and privileged DB secrets server-only. Rotate key versions.

Migrations committed, validated on local/disposable Supabase, same artifacts promoted, forward-compatible. Destructive change requires approval, backup and rollback. Synthetic seed data.

Resilience: backup/restore test, worker dedup/retry, health checks, circuit breakers, cost alerts and incident/key-revocation procedure.

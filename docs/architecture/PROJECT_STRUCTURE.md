# Monorepo structure

Status: Accepted; scaffold started.

```text
apps/web
packages/contracts
packages/shared
packages/ui
packages/db
 docs
 tests/e2e
 .github/workflows
 package.json / pnpm-workspace.yaml / turbo.json
```

Worker/mobile/desktop/domain/auth/AI/agent/tool/execution/observability packages are deferred until real implementation exists. Apps compose packages; shared contracts do not depend on server frameworks. Quality tasks include dev/build/lint/typecheck/test/e2e and db:types.

The Python-first migration adds apps/core-api for the private FastAPI
service and Python tests. Existing web and shared packages remain intact.
Durable Python workers and additional language-specific services will be
added only when their implementation and acceptance gates require them.

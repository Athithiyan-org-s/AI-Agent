# Project structure

```
apps/web/          Next.js App Router and API foundation
packages/contracts Zod shared schemas
packages/shared    response/error helpers
packages/ui       reusable React primitives
packages/db       database type boundary
 tests/e2e         Playwright smoke test
 docs              architecture and setup
```

Future worker, mobile, desktop, domain/auth, AI gateway/provider, agent/tool runtime, execution and observability packages are deferred until they contain actual code. App code composes packages; shared contracts avoid framework/server dependencies.

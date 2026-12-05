# RLS testing

Use the disposable local stack:

```bash
pnpm db:start
pnpm db:reset
pnpm db:test
pnpm db:lint
pnpm db:types
pnpm typecheck
```

pgTAP fixtures use synthetic identities and transaction rollback. Tests cover profiles, organization/workspace isolation, active/revoked membership, member role self-escalation, invitation role grants and acceptance/expiry, and private Storage upload/read/delete paths. CI starts Docker-backed Supabase locally, resets from migrations, executes pgTAP, generates types and typechecks.

Do not use service-role credentials to test RLS behavior; fixture setup runs as database owner and assertions switch to `authenticated` with JWT claims.

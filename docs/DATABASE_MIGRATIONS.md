# Database migrations

Migration SQL under `supabase/migrations` is the source of truth.

## Daily workflow
1. Start local stack: `pnpm db:start`.
2. Create a timestamped migration using the Supabase CLI: `supabase migration new descriptive_name`.
3. Edit the generated SQL.
4. Apply the complete migration chain to a disposable local DB: `pnpm db:reset`.
5. Run security tests: `pnpm db:test`.
6. Lint: `pnpm db:lint`.
7. Regenerate types: `pnpm db:types`.
8. Run application type checks: `pnpm typecheck`.
9. Commit migration and generated types together.

Never use the local reset command against a linked production database. Destructive changes require review, backups, and a rollback/forward-fix plan.

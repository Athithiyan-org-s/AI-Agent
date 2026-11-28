# Environment variables
Copy `.env.example` to `.env.local`; never commit it.
- `NEXT_PUBLIC_APP_URL`: public optional app URL.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public client config and readiness.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only admin key; bypasses RLS.
- `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`: server-only, optional future adapters.
- `WORKER_ENABLED`, `WORKER_SECRET`: worker settings, inactive in this phase.
- `NODE_ENV`, `LOG_LEVEL`: runtime/logging.
Validation reports variable names, never values. Admin client is isolated behind server-only imports.
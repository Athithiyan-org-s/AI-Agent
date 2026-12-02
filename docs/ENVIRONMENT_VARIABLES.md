# Environment variables

Copy `.env.example` to `apps/web/.env.local`; never commit it.

- `NODE_ENV`: runtime mode.
- `NEXT_PUBLIC_APP_URL`: public optional app URL.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: public Supabase endpoint/key; local values are printed by `supabase start`.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only privileged key; bypasses RLS. Never use in browser code.
- `RESEND_API_KEY` and `INVITATION_FROM_EMAIL`: optional server-only invitation email delivery configuration; without these, production invitation email sending fails closed.
- `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`: server-only optional future adapters.
- `WORKER_ENABLED`, `WORKER_SECRET`: worker settings, inactive in this phase.
- `LOG_LEVEL`: logging verbosity.

Validation reports variable names only, never values. Admin client is isolated behind server-only imports. Local Supabase CLI credentials are not stored in this file. Hosted Auth SMTP, email templates, redirect allowlist and password policy are managed in the Supabase project settings and remain unverified.

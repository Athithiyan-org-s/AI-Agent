# Phase 04 — Authentication and Workspace Management
## Hosted implementation and verification report

Verification snapshot: 2026-11-28. This report distinguishes hosted Supabase checks, disposable CI checks, and unverified external behavior.

## Repository checkpoint
- Repository: Athithiyan-org-s/AI-Agent
- Branch: feat/ai-platform-foundation
- Last recorded successful combined Application/Database CI snapshot: f24526dc893a17eef7a90b492a661a407b0b861a
- PR #1: https://github.com/Athithiyan-org-s/AI-Agent/pull/1 (open, draft, unmerged)

## Hosted Supabase project
- Project: AI Agent Project
- Project ref: imcxwffahbtprubnpzur
- Region: ap-northeast-2 (Seoul)
- PostgreSQL: 17.12
- State: ACTIVE_HEALTHY
- Recorded migration history: Phase 03 migrations plus Phase 04 migrations 004 and 009–014. Migration 014 is 20261128001400_secure_invitation_rpcs_and_durable_expiry.

No database reset or replay was performed on the hosted project. All changes were additive migrations. Hosted application tables remained empty outside transaction-scoped synthetic checks.

## Phase 04 implementation
- Auth signup, sign-in, verification resend, callback, forgot-password, password recovery, and sign-out routes/pages.
- Profile update and private avatar upload/signing endpoints.
- Personal workspace provisioning at signup.
- Organization/workspace provisioning, active workspace selection, workspace settings, team membership and invitation lifecycle.
- Invitation email provider interface with server-side Resend adapter.
- Production fail-closed behavior when invitation email delivery is not configured.
- Token rotation, persisted expiration, resend cooldown, audit history and role-limited RPC authorization.
- Login continuation for invite recipients preserves the token through sign-in.
- Redirect destinations are validated as app-local paths.
- Protected application layout rejects sessions without confirmed email and provides an explicit sign-out route for that state.

## Invitation database hardening (migration 014)
- Public accept, reject, resend, and organization provisioning RPCs are SECURITY INVOKER wrappers.
- Their narrowly scoped privileged implementations reside in the non-exposed private schema.
- Private implementations use an empty search_path, schema-qualified SQL references, auth.uid() checks and operation-specific role/email validation.
- Execute is revoked from PUBLIC and anon; public wrappers are executable by authenticated users only.
- Expired accept/reject attempts commit the expired status and audit trigger by returning NULL rather than raising after an update.
- The API maps expired acceptance/rejection to HTTP 410.
- Resend updates last_resent_at and enforces a 60-second database-level cooldown, in addition to token rotation and authorization checks.

## Hosted verification performed
- Confirmed migration 014 is recorded in Supabase migration history.
- Confirmed the four public RPCs are SECURITY INVOKER and the four private implementations are SECURITY DEFINER with an empty search_path.
- Confirmed anon execute is false and authenticated execute is true for public wrappers.
- Supabase security advisor: zero findings.
- Supabase health advisor: zero findings.
- Performance advisor: three informational unused-index notices remain; no indexes were dropped based only on empty-database usage counters.
- Transaction-scoped synthetic tests exercised an expired invitation and a valid invitation. The expired record changed to status expired and produced an audit event; the valid invitation created the expected membership and accepted status. A follow-up query confirmed synthetic auth users, profiles, workspaces and invitations had all been rolled back.

## Automated verification
### Application CI
Application CI passed on branch-head snapshot commit f24526dc893a17eef7a90b492a661a407b0b861a:
https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46135912666

The verified job completed formatting/whitespace, lint, TypeScript, unit tests, and the production build. Its steps all completed successfully.

### Database CI
Database CI also passed on the same branch-head snapshot:
https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46135912662

The verified job completed the disposable local Supabase startup, migration replay and synthetic seed, database lint, pgTAP security tests, TypeScript database type generation, and generated-types/application type-check. No hosted database reset or production database replay was performed by CI; CI used a disposable local stack.

The successful f24526d runs verify the branch snapshot at that commit. Documentation-only commits made after f24526d do not change application or database code, but each has its own CI runs; the current PR head's checks must pass before merge. The application code/test verification on commit 3852dbc and the database/migration verification on commit 1cf3ea8 remain part of the earlier evidence.

## Deployment prerequisites and configuration contract
The repository currently contains Application CI, Database CI, and a runner-check workflow; it does not contain an application deployment workflow. A successful Next.js production build is not a deployment, and no deployed application URL was available for live browser acceptance.

The production web app needs the following values in its hosting platform:
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: required by the Supabase server/browser clients. The anon key is public by design and remains protected by RLS; do not substitute the service-role key.
- `NEXT_PUBLIC_APP_URL`: set this to the deployed HTTPS application origin. Production invitation creation fails closed unless this is a valid HTTPS origin.
- `NODE_ENV=production`.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only. The admin Supabase client throws when this value is absent if/when that client is invoked. Never prefix it with `NEXT_PUBLIC_`.
- `RESEND_API_KEY` and `INVITATION_FROM_EMAIL`: server-side invitation-delivery configuration. Both must be present for the Resend adapter to send invitations; configure a sender identity/domain accepted by Resend. Missing configuration causes the production invitation endpoint to return 503 before creating an invitation.

Supabase Auth email confirmation and password recovery use Supabase Auth's email delivery configuration; workspace invitations use the separate Resend adapter. In Supabase Auth settings, set the Site URL to the deployed app origin, enable email confirmation, configure the SMTP sender/provider, and allow the deployed `/auth/callback` URL in the redirect allow-list. The signup and recovery screens build their callback URL from the browser's current origin, so the production app origin must be allowed. Keep all server-side credentials in the hosting provider's encrypted environment/secret store, not in GitHub files or client-exposed variables.

## External acceptance still outstanding
The connected Supabase tools available for this work expose project/database operations but not the hosted Auth control-plane configuration. Therefore this continuation could not inspect or verify:
- Hosted Auth Site URL and redirect allowlist.
- Email confirmation setting.
- SMTP provider configuration and sender/domain verification.
- Real Resend credentials in the app deployment environment.
- A deployed application URL and controlled test inbox.
- The hosting provider's deployment and encrypted environment configuration.

No real signup, confirmation email, password recovery email, invitation email, or live invite acceptance was triggered. The mocked Resend tests are not proof of email delivery. Supabase Auth SMTP and the application's Resend invitation adapter are separate delivery paths and must both be validated.

Before Phase 04 can be accepted, run a controlled live test after the production app URL and Auth/SMTP configuration are available:
1. Register a dedicated test account and confirm the verification email returns through /auth/callback.
2. Sign in and verify protected pages reject an unconfirmed account.
3. Request a password recovery email, follow the callback, and set a new password.
4. Invite a second controlled test account, follow the email link, sign in with the invited email, accept, and confirm the new membership.
5. Verify decline, expiry, resend cooldown and token rotation with controlled test invitations.
6. Confirm provider delivery results and check logs do not contain raw tokens or credentials.

The variable names are listed in .env.example; its values are placeholders, not production credentials. Keep SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, SMTP credentials, and any AI provider secrets in the appropriate server-side secret manager; do not paste them into GitHub files or chat.

## Phase status
**PARTIALLY COMPLETE.** Code, migration 014, hosted database security checks, synthetic remote tests, Application CI, and Database CI have passed. The phase remains open pending live hosted Auth/SMTP and end-to-end email/browser acceptance. Phase 05 remains blocked.

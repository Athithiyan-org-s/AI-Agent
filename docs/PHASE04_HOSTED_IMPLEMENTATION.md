# Phase 04 — Authentication and Workspace Management

## Hosted implementation and verification report

Verification snapshot: 2026-11-28. This report distinguishes hosted Supabase checks, disposable CI checks, and unverified external behavior.

## Repository checkpoint

- Repository: Athithiyan-org-s/AI-Agent
- Branch: feat/ai-platform-foundation
- Verified application/database code snapshot: `6f28473ddab7dca21a8346c1cdf351803ee05c3c`
- PR #1: https://github.com/Athithiyan-org-s/AI-Agent/pull/1 (open, draft, unmerged)

## Hosted Supabase project

- Project: AI Agent Project
- Project ref: imcxwffahbtprubnpzur
- Region: ap-northeast-2 (Seoul)
- PostgreSQL: 17.12
- State: ACTIVE_HEALTHY
- Recorded migration history: Phase 03 and Phase 04 migrations 001–014, including 004 and 009–014. Migration 014 is 20261128001400_secure_invitation_rpcs_and_durable_expiry.

No database reset or replay was performed on the hosted project. All changes were additive migrations. At the latest read-only verification, the six public application tables (profiles, organizations, workspaces, workspace_members, invitations, audit_events) had RLS enabled and forced, and contained zero application rows.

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
- Their narrowly scoped privileged implementations reside in the private schema, which is not included in Supabase REST's exposed schema list.
- Private implementations use an empty search_path, schema-qualified SQL references, auth.uid() checks and operation-specific role/email validation.
- Execute is revoked from PUBLIC and anon; public wrappers are executable by authenticated users only.
- Expired accept/reject attempts commit the expired status and audit trigger by returning NULL rather than raising after an update.
- The API maps expired acceptance/rejection to HTTP 410.
- Resend updates last_resent_at and enforces a 60-second database-level cooldown, in addition to token rotation and authorization checks.

## Hosted verification performed

- Confirmed migrations 001–014 are recorded in hosted migration history.
- Confirmed the four public RPCs are SECURITY INVOKER and the four private implementations are SECURITY DEFINER with an empty search_path.
- Confirmed anon execute is false and authenticated execute is true for the intended public wrappers and private implementation functions.
- Confirmed all six public application tables have RLS enabled and forced.
- Supabase security advisor: zero findings.
- Supabase health advisor: zero findings.
- Performance advisor: three informational unused-index notices remain; no indexes were dropped based only on empty-database usage counters.
- Transaction-scoped synthetic tests exercised an expired invitation and a valid invitation. The expired record changed to status expired and produced an audit event; the valid invitation created the expected membership and accepted status. Follow-up checks confirmed synthetic auth users, profiles, workspaces and invitations were rolled back.

## Automated verification

### Application CI

Application CI passed on code snapshot `6f28473ddab7dca21a8346c1cdf351803ee05c3c`:

https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46139799192

The verified job completed formatting/whitespace, lint, TypeScript, 38 unit tests, the Next.js production build, Playwright Chromium installation and 5 Playwright browser tests. The browser suite covered:

1. Existing landing-page smoke test.
2. Signup page identity and confirmation controls.
3. Password-recovery page request controls (no email was sent).
4. Invitation recipient sign-in continuation preserves its token.
5. Accept/decline actions are disabled when the token is absent.

These browser tests inspect UI/navigation only. They do not submit real Auth/email requests or prove hosted email delivery.

### Database CI

Database CI passed on the same code snapshot:

https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46139799244

The verified job completed disposable local Supabase startup, migration replay and synthetic seed, database lint, pgTAP security tests, TypeScript database type generation, generated-type/application type-check, and generated type upload. This is CI against a disposable stack; it did not reset or replay the hosted database.

## Deployment prerequisites and configuration contract

The repository contains Application CI, Database CI, and a runner-check workflow; it does not contain an application deployment workflow. A successful Next.js production build is not a deployment. The Vercel deployment step is intentionally deferred by the owner for a later hosting/deployment pass; no Vercel project or application deployment was created.

The production web app needs the following values in its hosting platform:

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`: required by the Supabase server/browser clients. The anon/publishable key is public by design and remains protected by RLS; do not substitute the service-role key.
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
- The hosting provider's encrypted environment configuration.

No real signup, confirmation email, password recovery email, invitation email, or live invite acceptance was triggered. The mocked Resend tests and browser smoke tests are not proof of email delivery. Supabase Auth SMTP and the application's Resend invitation adapter are separate delivery paths and must both be validated.

Before Phase 04 can be accepted, run a controlled live test after the production app URL and Auth/SMTP configuration are available:

1. Register a dedicated test account and confirm the verification email returns through `/auth/callback`.
2. Sign in and verify protected pages reject an unconfirmed account.
3. Request a password recovery email, follow the callback, and set a new password.
4. Invite a second controlled test account, follow the email link, sign in with the invited email, accept, and confirm the new membership.
5. Verify decline, expiry, resend cooldown and token rotation with controlled test invitations.
6. Confirm provider delivery results and check logs do not contain raw tokens or credentials.

The variable names are listed in `.env.example`; its values are placeholders, not production credentials. Keep `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, SMTP credentials, and any AI provider secrets in the appropriate server-side secret manager; do not paste them into GitHub files or chat.

## Phase status

**PARTIALLY COMPLETE.** The authentication/workspace implementation, hosted migrations and database hardening, hosted synthetic checks, Application CI (including Playwright browser smoke tests), and Database CI have passed. The phase remains open pending live hosted Auth/SMTP, Resend delivery, deployed-app and end-to-end account acceptance. Phase 05 remains blocked.

## Existing membership acceptance remediation (#35)

An authenticated matching-email recipient can accept a valid pending invitation
only if no membership row already exists. An active, pending, suspended or
revoked membership returns HTTP 409 with `WORKSPACE_MEMBERSHIP_EXISTS`, without
changing its role or status or consuming the invitation. The administrator
must resolve the membership explicitly; invitation acceptance must not
reactivate or escalate access. The additive migration uses the existing unique
membership constraint to avoid a check-then-insert race. Same-token acceptance
remains serialized by the invitation row lock.

The migration and pgTAP/API/UI regression sources are proposed on a development
branch; database replay, race testing and final application CI must be verified
before acceptance. The hosted database has not been modified. Live HTTPS,
Auth/SMTP and Resend acceptance remain open under #4. Do not mark this phase
complete from disposable CI evidence alone.

## Account settings completion slice — 2026-12-06

Owner verification identified that /app/account-settings was still a
placeholder. The candidate implements account identity display using the
existing verified-email application shell, a real browser-local appearance
selector sharing the shell's theme state, and entry points to the existing
profile editor, password recovery, workspace management and POST sign-out.
The route remains under the existing Auth layout. No user-controlled
identity, new Auth service, password mutation API, credential, database
migration or hosted configuration change is added. Email changes and MFA
management are explicitly unavailable. Password recovery delivery remains
dependent on the previously documented hosted Auth/SMTP acceptance gates.
Unit and disposable authenticated browser tests cover the settings route,
theme persistence/synchronization, link targets, mobile fit and sign-out.
Fresh CI and owner acceptance are pending; this does not close Phase 04.

## Phase 04–05 completion sprint — 2026-12-06

Baseline Develop `7f1df3542115651fdc27170b9d5e96b0743b71ca` passed Application CI 47609328332,
Database CI 47609328405 and Python Core CI 47609328360. PR #51 account
settings is merged. The new candidate isolates the workspace settings form
by resolved route, blocks duplicate save submissions, rejects a mismatched
workspace response and discards stale mutation feedback on navigation.
Owner role controls now show the actual immutable owner role.

The disposable Application CI fixture provisions two confirmed synthetic
accounts. Browser tests exercise invitation acceptance and decline, wrong
account and old-token denial, membership-conflict rejection, owner role
display, role mutation, revocation, member removal and cross-tenant access
before and after membership. The tests seed pending invitations and exercise
token rotation/cooldown through the authenticated owner's existing Data API
and RPC; this is deliberately not a simulated successful email provider or
a production bypass. Live invitation creation/resend delivery remains
unverified. A second browser test exercises real avatar upload, replacement,
signed preview and removal. Existing bounded cleanup and conflict safety
remain intact; durable crash recovery still requires a reviewed job design
and migration, not a destructive storage sweep.

Read-only hosted verification on 2026-12-06: project ACTIVE_HEALTHY,
security advisor zero findings, health advisor zero findings. Fourteen
foundation migrations 001–014 are recorded by name, plus two hosted-only
DeepSeek migrations (versions 20261202160427 and 20261202162929). Develop's
invitation-existing-membership-conflict migration and Phase 06 registry
migration are not recorded by name in hosted history. Names/versions alone
do not establish SQL parity. Reconcile migration identities and exact SQL
on a safe staging stack before approval; do not reset or repair hosted
migration history speculatively.

Email-change and MFA management are separate account-security enhancements,
not original Phase 04 exit criteria. They remain unavailable until the
full confirmation, session-assurance, login, API and RLS policies are
designed and verified with the independent Python migration. Hosted
SMTP/Resend, manual acceptance, durable avatar recovery and exact-head CI
remain open. No hosted changes or email actions were performed.

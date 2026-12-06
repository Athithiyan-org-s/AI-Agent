# Authentication

Supabase Auth is the identity provider. The app uses Next.js App Router with `@supabase/ssr` browser and server clients, cookie refresh middleware, and server-side `auth.getUser()` verification.

## Implemented

- Email/password signup, sign-in and sign-out.
- Verification callback, success/failure pages and resend verification.
- Password recovery and password reset callback.
- Protected `/app` routes and server-page checks.
- Safe relative callback redirects.
- Signup metadata stores display name only. The hosted auth trigger atomically creates the profile, personal workspace and owner membership.
- Password UI requires at least 12 characters and confirms matching input.

## Hosted configuration

Required application variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`. Server-only optional variables include `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `INVITATION_FROM_EMAIL`. No server secret belongs in a `NEXT_PUBLIC_` variable.

Hosted Auth SMTP, email templates, password-strength settings, Site URL and redirect allowlist have not been configured or verified through this integration. Email confirmation is controlled by hosted Supabase Auth settings, not the frontend success state. OAuth buttons are omitted because no provider is configured.

## Recovery

Recovery links exchange their code through the auth callback and redirect to the reset page. Password update requires an active recovery session. Expired/invalid links return an error state.

## Appearance

The global light/dark theme toggle persists the user's preference; initial appearance follows the system preference.

## Session security

Browser/server clients use SSR cookie sessions. Middleware refreshes and protects app routes; server handlers call `getUser()` before private operations. Client-supplied user identifiers are not used as identity proof. Service-role client is server-only and not used for ordinary profile/workspace actions.

## Remaining verification

The local signup confirmation and password recovery flows passed the owner's
manual acceptance on December 6, 2026. This candidate adds automated
production-mode browser coverage using disposable Supabase and Mailpit,
including unconfirmed login denial, confirmation callback, recovery,
old-password rejection and new-password login. The browser journey must
pass on the exact candidate before it is considered verified.

The committed local configuration still defaults to automatic confirmation.
Application CI overrides that setting only in its disposable checkout and
starts Mailpit. For an explicitly disposable local stack, enable
`auth.email.enable_confirmations`, set the local site URL and allowed
redirect origin to `http://127.0.0.1:3000`, restart Supabase, and opt in
with `E2E_EMAIL_AUTH=1` when running the targeted Playwright spec. The
test refuses non-loopback Supabase URLs and does not use the service role.

Hosted SMTP/email delivery and controlled hosted journeys remain
unverified. Configure hosted Auth settings and deploy the app to an
approved test URL before production use.

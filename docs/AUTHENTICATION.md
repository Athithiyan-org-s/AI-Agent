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

Hosted SMTP/email delivery and real signup/login/recovery E2E have not been tested. Configure hosted Auth settings and deploy the app to a test URL before production use.

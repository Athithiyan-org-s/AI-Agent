# Authentication
Supabase Auth is the identity provider. The app uses Next.js App Router and the current Supabase SSR package, with cookie-based browser/server clients. Signup metadata is display name; database trigger atomically creates profile and personal workspace/owner membership. Sign-in/out, verification callback/resend, password recovery/reset are implemented. Middleware refreshes cookies and protects /app; server pages use auth.getUser().

Password minimum is 12 characters; UI recommends mixed case, digits and symbols. Configure hosted Auth password rules and email confirmations before production. Callback next paths are restricted to safe relative URLs. OAuth buttons are omitted because no provider is configured.

Required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_APP_URL. Configure hosted Site URL and redirect allowlist. Hosted SMTP/verification integration is not tested.
# Authentication
Supabase Auth is the identity provider. The installed @supabase/ssr package integrates with Next.js App Router. Signup creates Auth identity and display-name metadata; the migration trigger atomically creates profile and personal workspace/owner membership. Sign-in/out, verification callback and password recovery/reset flows are implemented. Middleware refreshes cookies and protects /app; server pages call auth.getUser().

Password minimum is 12 characters; UI recommends mixed case, digits and symbols. Configure hosted Auth policy and email confirmations before production. Callback next paths are restricted to safe relative URLs. OAuth buttons are omitted because no provider is configured.

Required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_APP_URL. Configure hosted Site URL and redirect allowlist. Hosted SMTP/verification integration is not tested.
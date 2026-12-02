import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/server/supabase/server';

export default async function Verified() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/auth/error?reason=unverified');
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="eyebrow">Email verification</p>
        <h1>Email verified</h1>
        <p className="muted">
          Supabase Auth confirmed your email address. You can continue to your
          workspace.
        </p>
        <Link className="primary" href="/app">
          Open workspace
        </Link>
      </section>
    </main>
  );
}

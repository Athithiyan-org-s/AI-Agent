import Link from 'next/link';
import { BrandLink } from '@/components/brand/brand-link';
import { redirect } from 'next/navigation';
import { safeNextPath } from '@/server/auth-redirect';
import { createSupabaseServerClient } from '@/server/supabase/server';

export default async function Verified({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/auth/error?reason=unverified');
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <BrandLink />
        <p className="eyebrow">Email verification</p>
        <h1>Email verified</h1>
        <p className="muted">
          Supabase Auth confirmed your email address. You can continue to your
          workspace.
        </p>
        <Link className="primary" href={safeNextPath(next ?? null)}>
          Continue
        </Link>
      </section>
    </main>
  );
}

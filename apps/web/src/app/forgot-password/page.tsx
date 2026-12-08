'use client';
import Link from 'next/link';
import { BrandLink } from '@/components/brand/brand-link';
import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/server/supabase/browser';
export default function Forgot() {
  const [email, setEmail] = useState(''),
    [msg, setMsg] = useState(''),
    [err, setErr] = useState(''),
    [busy, setBusy] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const s = createSupabaseBrowserClient();
      const { error } = await s.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: location.origin + '/auth/callback?next=/reset-password' },
      );
      if (error) throw error;
      setMsg('If the account exists, a recovery email has been sent.');
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <BrandLink />
        <Link href="/login">← Sign in</Link>
        <h1>Reset password</h1>
        <form
          className="auth-form"
          onSubmit={submit}
          data-auth-hydrated={hydrated ? 'true' : 'false'}
        >
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          {err && (
            <p role="alert" className="notice error">
              {err}
            </p>
          )}
          {msg && (
            <p role="status" className="notice success">
              {msg}
            </p>
          )}
          <button className="primary" disabled={!hydrated || busy}>
            {busy ? 'Sending…' : 'Send recovery email'}
          </button>
        </form>
      </section>
    </main>
  );
}

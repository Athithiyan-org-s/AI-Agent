'use client';
import Link from 'next/link';
import { useState } from 'react';
import { createSupabaseBrowserClient } from '@/server/supabase/browser';
export default function Signup() {
  const [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [pw, setPw] = useState(''),
    [confirm, setConfirm] = useState(''),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState(''),
    [err, setErr] = useState('');
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) {
      setErr('Enter your full name.');
      return;
    }
    if (pw.length < 12) {
      setErr('Password must contain at least 12 characters.');
      return;
    }
    if (pw !== confirm) {
      setErr('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const s = createSupabaseBrowserClient();
      const { data, error } = await s.auth.signUp({
        email: email.trim().toLowerCase(),
        password: pw,
        options: {
          data: { display_name: name.trim() },
          emailRedirectTo:
            location.origin + '/auth/callback?next=/auth/verified',
        },
      });
      if (error) throw error;
      if (data.session) {
        location.assign('/app');
        return;
      }
      setMsg(
        'Registration submitted. Check your inbox for the verification email.',
      );
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    setErr('');
    try {
      const s = createSupabaseBrowserClient();
      const { error } = await s.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo:
            location.origin + '/auth/callback?next=/auth/verified',
        },
      });
      if (error) throw error;
      setMsg(
        'If verification is available for this address, a new email was sent.',
      );
    } catch (x) {
      setErr(x instanceof Error ? x.message : 'Resend failed');
    }
  }
  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link className="brand" href="/">
          ✦ AI Agent Platform
        </Link>
        <h1>Create your account</h1>
        <p className="muted">Start your personal AI workspace.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Full name
            <input
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type={show ? 'text' : 'password'}
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              required
              minLength={12}
            />
            <button type="button" onClick={() => setShow((v) => !v)}>
              {show ? 'Hide' : 'Show'} password
            </button>
            <small>12+ characters; use mixed case, numbers and symbols.</small>
          </label>
          <label>
            Confirm password
            <input
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </label>
          {err && (
            <p className="notice error" role="alert">
              {err}
            </p>
          )}
          {msg && (
            <p className="notice success" role="status">
              {msg}
            </p>
          )}
          <button className="primary full" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
          {msg && (
            <button type="button" className="secondary full" onClick={resend}>
              Resend verification email
            </button>
          )}
        </form>
        <p className="center muted">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}

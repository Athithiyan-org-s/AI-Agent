'use client';

import Link from 'next/link';
import { BrandLink } from '@/components/brand/brand-link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function AcceptInvitation() {
  const token = useSearchParams().get('token') || '';
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const loginHref = token
    ? `/login?next=${encodeURIComponent(`/invite/accept?token=${token}`)}`
    : '/login';

  async function action(kind: 'accept' | 'reject') {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch(
        kind === 'accept'
          ? '/api/invitations/accept'
          : '/api/invitations/reject',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        },
      );
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || 'Invitation action failed');

      setMessage(
        kind === 'accept'
          ? 'Invitation accepted. Redirecting…'
          : 'Invitation declined.',
      );
      if (kind === 'accept') window.location.assign('/app');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Invitation action failed',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <BrandLink />
        <h1>Workspace invitation</h1>
        <p>Sign in with the email address invited to this workspace.</p>
        <p className="muted">
          <Link href={loginHref}>Sign in to continue with this invitation</Link>
        </p>
        <button
          className="primary"
          disabled={!token || busy}
          onClick={() => action('accept')}
        >
          {busy ? 'Processing…' : 'Accept invitation'}
        </button>
        <button
          className="secondary full"
          disabled={!token || busy}
          onClick={() => action('reject')}
        >
          Decline invitation
        </button>
        {message && (
          <p role="status" className="notice success">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}

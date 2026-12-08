'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import type { GeminiConnectionStatus } from '@/server/ai/gemini-connection';
import styles from '../account-settings/account-settings.module.css';

const stateLabels = {
  disconnected: 'Not connected',
  pending_verification: 'Saved — verification required',
  credential_verified: 'Credential verified — inference disabled',
  verification_expired: 'Verification expired',
};

export default function GeminiConnectionForm({
  workspaceId,
}: {
  workspaceId: string;
}) {
  const [status, setStatus] = useState<GeminiConnectionStatus | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const mutating = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);
  const url =
    '/api/ai/gemini-connection?workspaceId=' + encodeURIComponent(workspaceId);

  const load = useCallback(async () => {
    if (mutating.current) return;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok)
        throw new Error(
          response.status === 404
            ? 'Gemini connection is not enabled yet.'
            : 'Could not load your connection.',
        );
      const body = await response.json();
      if (!controller.signal.aborted) setStatus(body.data);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setStatus(null);
        setError(
          cause instanceof Error ? cause.message : 'Connection unavailable.',
        );
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }, [url]);

  useEffect(() => {
    void load();
    return () => activeRequest.current?.abort();
  }, [load]);

  async function mutate(method: 'PUT' | 'DELETE', event?: FormEvent) {
    event?.preventDefault();
    if (busy || !status || (method === 'PUT' && !input.current?.value)) return;
    if (mutating.current) return;
    mutating.current = true;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError('');
    setMessage('');
    const body =
      method === 'PUT'
        ? { revision: status.revision, api_key: input.current?.value }
        : { revision: status.revision };
    // Do not retain submitted key text in React state or browser storage.
    if (input.current) input.current.value = '';
    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!response.ok)
        throw new Error(
          response.status === 429
            ? 'Wait a few seconds before replacing the key, then refresh.'
            : 'Connection change not confirmed. Refresh status before retrying.',
        );
      const result = await response.json();
      if (!controller.signal.aborted) {
        setStatus(result.data);
        setMessage(
          method === 'PUT'
            ? 'Key saved securely. Verification is required before use.'
            : 'Gemini connection disconnected.',
        );
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        setStatus(null);
        setError(
          cause instanceof Error
            ? cause.message
            : 'Connection change not confirmed. Refresh status.',
        );
      }
    } finally {
      mutating.current = false;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <section className={styles.root} aria-labelledby="ai-settings-heading">
      <header className="dashboard-welcome">
        <p className="page-eyebrow">AI provider settings</p>
        <h2 id="ai-settings-heading">Connect Google Gemini</h2>
        <p>
          Use your own Gemini API key. Your connection is private to you in the
          active workspace.
        </p>
      </header>
      <section className={styles.card} aria-labelledby="connection-heading">
        <h3 id="connection-heading">Gemini connection</h3>
        <p>
          Create an API key in{' '}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
          >
            Google AI Studio
          </a>
          . Only independently verified free-tier access is supported.
        </p>
        <p role="status">
          {busy
            ? 'Checking connection…'
            : status
              ? stateLabels[status.state]
              : 'Status unavailable'}
        </p>
        {status?.model_id && <p>Configured model: {status.model_id}</p>}
        {status?.verified_until && (
          <p>
            Credential verification expires:{' '}
            {new Date(status.verified_until).toLocaleString()}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        {status && (
          <form
            className={styles.root}
            onSubmit={(event) => void mutate('PUT', event)}
          >
            <div className={styles.field}>
              <label htmlFor="gemini-api-key">Your Gemini API key</label>
              <input
                id="gemini-api-key"
                ref={input}
                type="password"
                autoComplete="new-password"
                spellCheck={false}
                required
                minLength={16}
                maxLength={4096}
                disabled={busy}
                aria-describedby="gemini-key-help"
              />
            </div>
            <p className="muted" id="gemini-key-help">
              Keys are encrypted on the server and are never displayed again.
              Saving a key does not authorize live inference.
            </p>
            <button className="button-secondary" type="submit" disabled={busy}>
              {status.state === 'disconnected'
                ? 'Connect Gemini'
                : 'Replace API key'}
            </button>
          </form>
        )}
        {status && status.state !== 'disconnected' && (
          <button
            className="button-secondary"
            type="button"
            disabled={busy}
            onClick={() => void mutate('DELETE')}
          >
            Disconnect Gemini
          </button>
        )}
        <button
          className="button-secondary"
          type="button"
          disabled={busy}
          onClick={() => void load()}
        >
          Refresh status
        </button>
        <Link href="/app/account-settings">Back to account settings</Link>
      </section>
    </section>
  );
}

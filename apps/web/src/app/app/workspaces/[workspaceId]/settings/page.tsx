'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

type Workspace = {
  id: string;
  name: string;
  kind: 'personal' | 'organization';
};

export default function WorkspaceSettings({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const [id, setId] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const loadRequestId = useRef(0);

  useEffect(() => {
    params.then((value) => setId(value.workspaceId));
  }, [params]);

  const loadSettings = useCallback(async () => {
    if (!id) return;
    const requestId = ++loadRequestId.current;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/workspaces/' + id);
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not load workspace settings.');
      if (requestId !== loadRequestId.current) return;
      setWorkspace(data.workspace);
      setWorkspaceName(data.workspace.name);
      setOrganizationName(data.organization?.name || '');
      setSlug(data.organization?.slug || '');
    } catch (cause) {
      if (requestId === loadRequestId.current)
        setError(
          cause instanceof Error
            ? cause.message
            : 'Could not load workspace settings.',
        );
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadSettings();
    return () => {
      loadRequestId.current += 1;
    };
  }, [loadSettings]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !workspace) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const body: Record<string, string> = { workspaceName };
      if (workspace.kind === 'organization') {
        body.organizationName = organizationName;
        body.organizationSlug = slug;
      }
      const response = await fetch('/api/workspaces/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not save settings.');
      setMessage('Workspace settings saved.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save settings.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="app-page">
      <section className="dashboard" aria-busy={loading || busy}>
        <h2>Workspace settings</h2>
        <p>
          <Link href={'/app/workspaces/' + id + '/team'}>Manage team →</Link>
        </p>
        {loading && (
          <p role="status" aria-live="polite">
            Loading workspace settings…
          </p>
        )}
        {!loading && error && !workspace && (
          <div className="feedback feedback-error" role="alert">
            <div>
              <strong>Settings could not be loaded.</strong>
              <p>{error}</p>
            </div>
            <button
              className="secondary"
              type="button"
              onClick={() => void loadSettings()}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}
        {!loading && workspace && (
          <form
            className="auth-form dashboard-card"
            onSubmit={save}
            aria-busy={busy}
          >
            <label>
              Workspace name
              <input
                value={workspaceName}
                onChange={(event) => {
                  setWorkspaceName(event.target.value);
                  setError('');
                  setMessage('');
                }}
                required
                maxLength={160}
              />
            </label>
            {workspace.kind === 'organization' && (
              <>
                <label>
                  Organization name
                  <input
                    value={organizationName}
                    onChange={(event) => {
                      setOrganizationName(event.target.value);
                      setError('');
                      setMessage('');
                    }}
                    required
                    maxLength={160}
                  />
                </label>
                <label htmlFor="organization-slug">
                  Organization slug
                  <input
                    id="organization-slug"
                    value={slug}
                    onChange={(event) => {
                      setSlug(
                        event.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, ''),
                      );
                      setError('');
                      setMessage('');
                    }}
                    pattern="[a-z0-9]+(-[a-z0-9]+)*"
                    minLength={2}
                    maxLength={80}
                    required
                    aria-describedby="organization-slug-help"
                  />
                </label>
                <small id="organization-slug-help" className="muted">
                  Use 2–80 lowercase letters, numbers, and single hyphens.
                </small>
              </>
            )}
            <button className="primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save settings'}
            </button>
          </form>
        )}
        {message && (
          <p role="status" className="feedback feedback-success">
            {message}
          </p>
        )}
        {error && !loading && workspace && (
          <p role="alert" className="feedback feedback-error">
            {error}
          </p>
        )}
      </section>
    </section>
  );
}

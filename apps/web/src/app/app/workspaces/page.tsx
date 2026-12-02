'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type WorkspaceMembership = {
  workspace_id: string;
  role: string;
  workspaces: { name: string; kind: string } | null;
};

export default function Workspaces() {
  const [items, setItems] = useState<WorkspaceMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [switchingId, setSwitchingId] = useState('');
  const [activeId, setActiveId] = useState('');
  const [activeStatusError, setActiveStatusError] = useState('');
  const [org, setOrg] = useState('');
  const [slug, setSlug] = useState('');
  const [wname, setWname] = useState('');

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    setErr('');
    setLoadError(false);
    try {
      const [response, activeResponse] = await Promise.all([
        fetch('/api/workspaces'),
        fetch('/api/workspaces/active').catch(() => null),
      ]);
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not load workspaces.');
      setItems(data.workspaces || []);
      if (activeResponse?.ok) {
        try {
          const activeData = await activeResponse.json();
          setActiveId(activeData.activeWorkspaceId || '');
          setActiveStatusError('');
        } catch {
          setActiveId('');
          setActiveStatusError(
            'Active workspace could not be confirmed. You can still switch workspaces.',
          );
        }
      } else {
        setActiveId('');
        setActiveStatusError(
          'Active workspace could not be confirmed. You can still switch workspaces.',
        );
      }
    } catch (cause) {
      setLoadError(true);
      setErr(
        cause instanceof Error ? cause.message : 'Could not load workspaces.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  async function select(id: string) {
    if (switchingId || busy) return;
    setErr('');
    setSwitchingId(id);
    try {
      const response = await fetch('/api/workspaces/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId: id }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not switch workspace.');
      setActiveId(data.activeWorkspaceId || id);
      location.assign('/app');
    } catch (cause) {
      setLoadError(false);
      setErr(
        cause instanceof Error ? cause.message : 'Could not switch workspace.',
      );
      setSwitchingId('');
    }
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (busy || switchingId) return;
    setBusy(true);
    setErr('');
    setLoadError(false);
    try {
      const response = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: org, slug, workspaceName: wname }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not create organization.');
      location.assign('/app/workspaces');
    } catch (cause) {
      setLoadError(false);
      setErr(
        cause instanceof Error
          ? cause.message
          : 'Could not create organization.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="app-page">
      <section className="dashboard">
        <h2>Workspaces</h2>
        <p className="muted">
          Only active memberships are selectable. Your current workspace is
          marked below.
        </p>
        {activeStatusError && !loading && (
          <p className="feedback feedback-warning" role="status">
            {activeStatusError}
          </p>
        )}

        {loading && (
          <p role="status" aria-live="polite">
            Loading workspaces…
          </p>
        )}
        {!loading && !err && items.length === 0 && (
          <article className="dashboard-card">
            <h3>No workspaces found</h3>
            <p className="muted">
              Create an organization workspace below to get started.
            </p>
          </article>
        )}
        {!loading &&
          items.map((item) => (
            <article
              className="dashboard-card workspace-row"
              key={item.workspace_id}
              aria-busy={switchingId === item.workspace_id}
            >
              <div>
                <strong>{item.workspaces?.name || 'Unnamed workspace'}</strong>
                <p className="muted">
                  {item.workspaces?.kind || 'Workspace'} · {item.role}
                </p>
                {activeId === item.workspace_id && (
                  <span
                    className="workspace-active-badge"
                    aria-label="Current active workspace"
                  >
                    Active workspace
                  </span>
                )}
              </div>
              <button
                className="secondary"
                onClick={() => void select(item.workspace_id)}
                disabled={
                  Boolean(switchingId) || busy || activeId === item.workspace_id
                }
              >
                {switchingId === item.workspace_id
                  ? 'Switching…'
                  : activeId === item.workspace_id
                    ? 'Current'
                    : 'Switch'}
              </button>
              <Link href={'/app/workspaces/' + item.workspace_id + '/team'}>
                Team settings →
              </Link>
            </article>
          ))}
        {switchingId && (
          <p className="feedback feedback-info" role="status">
            Switching workspace…
          </p>
        )}
        {!loading && loadError && err && (
          <div className="feedback feedback-error" role="alert">
            <div>
              <strong>Workspace list could not be loaded.</strong>
              <p>{err}</p>
            </div>
            <button
              className="secondary"
              type="button"
              onClick={() => void loadWorkspaces()}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}
        {err && !loading && !loadError && (
          <p className="feedback feedback-error" role="alert">
            {err}
          </p>
        )}

        <article className="dashboard-card">
          <h2>Create organization workspace</h2>
          <form className="auth-form" onSubmit={create}>
            <label>
              Organization name
              <input
                value={org}
                onChange={(event) => {
                  setOrg(event.target.value);
                  setErr('');
                }}
                required
                maxLength={160}
              />
            </label>
            <label>
              Slug
              <input
                value={slug}
                onChange={(event) => {
                  setSlug(
                    event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                  );
                  setErr('');
                }}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                minLength={2}
                maxLength={80}
                aria-describedby="workspace-slug-help"
              />
            </label>
            <label htmlFor="workspace-slug">Slug</label>
            <input
              id="workspace-slug"
              value={slug}
              onChange={(event) => {
                setSlug(
                  event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                );
                setErr('');
              }}
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              minLength={2}
              maxLength={80}
              aria-describedby="workspace-slug-help"
            />
            <small id="workspace-slug-help" className="muted">
              Use 2–80 lowercase letters, numbers, and single hyphens.
            </small>
            <label>
              Workspace name
              <input
                value={wname}
                onChange={(event) => {
                  setWname(event.target.value);
                  setErr('');
                }}
                required
                maxLength={160}
              />
            </label>
            <button className="primary" disabled={busy || Boolean(switchingId)}>
              {busy ? 'Creating…' : 'Create organization'}
            </button>
          </form>
        </article>
      </section>
    </section>
  );
}

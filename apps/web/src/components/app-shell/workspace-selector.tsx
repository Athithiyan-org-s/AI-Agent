'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShellIcon } from './icons';

type WorkspaceOption = {
  workspace_id: string;
  role: string;
  workspaces: { id: string; name: string; kind: string } | null;
};

export function WorkspaceSelector() {
  const router = useRouter();
  const [items, setItems] = useState<WorkspaceOption[]>([]);
  const [active, setActive] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      const [membershipsResult, activeResult] = await Promise.allSettled([
        fetch('/api/workspaces', { credentials: 'same-origin' }),
        fetch('/api/workspaces/active', { credentials: 'same-origin' }),
      ]);
      try {
        if (membershipsResult.status === 'rejected')
          throw membershipsResult.reason;
        const membershipsResponse = membershipsResult.value;
        const membershipsData = await membershipsResponse.json();
        if (!membershipsResponse.ok)
          throw new Error(membershipsData.error || 'Could not load workspaces');
        const available: WorkspaceOption[] = membershipsData.workspaces || [];
        let activeId = available[0]?.workspace_id || '';
        let activeWarning = '';
        if (activeResult.status === 'fulfilled') {
          try {
            const activeResponse = activeResult.value;
            const activeData = await activeResponse.json();
            if (activeResponse.ok && activeData.activeWorkspaceId)
              activeId = activeData.activeWorkspaceId;
            else
              activeWarning =
                activeData.error ||
                'Could not confirm active workspace; using the first available workspace.';
          } catch {
            activeWarning =
              'Could not confirm active workspace; using the first available workspace.';
          }
        } else {
          activeWarning =
            'Could not confirm active workspace; using the first available workspace.';
        }
        if (!mounted) return;
        setItems(available);
        setActive(
          available.some((item) => item.workspace_id === activeId)
            ? activeId
            : available[0]?.workspace_id || '',
        );
        setError(activeWarning);
      } catch (cause) {
        if (mounted) {
          setItems([]);
          setActive('');
          setError(
            cause instanceof Error ? cause.message : 'Workspace loading failed',
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  async function switchWorkspace(workspaceId: string) {
    if (!workspaceId || workspaceId === active || busy) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/workspaces/active', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Workspace switch failed');
      if (data.activeWorkspaceId !== workspaceId) {
        throw new Error(
          'Workspace switch was not confirmed. Your current workspace remains selected.',
        );
      }
      setActive(workspaceId);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Workspace switch failed',
      );
    } finally {
      setBusy(false);
    }
  }

  const activeItem = items.find((item) => item.workspace_id === active);
  return (
    <div className="workspace-select-wrap" aria-busy={loading || busy}>
      <label className="workspace-select-label" htmlFor="active-workspace">
        Workspace
      </label>
      <div className="workspace-select-control">
        <ShellIcon name="building" size={16} />
        <select
          id="active-workspace"
          aria-label="Active workspace"
          aria-describedby={error ? 'workspace-selector-feedback' : undefined}
          value={active}
          disabled={loading || busy || !items.length}
          onChange={(event) => void switchWorkspace(event.target.value)}
        >
          {loading && <option value="">Loading workspaces…</option>}
          {!loading && !items.length && (
            <option value="">No available workspaces</option>
          )}
          {items.map((item) => (
            <option key={item.workspace_id} value={item.workspace_id}>
              {item.workspaces?.name || 'Workspace'}
              {item.workspaces?.kind === 'personal' ? ' · Personal' : ''}
            </option>
          ))}
        </select>
        <ShellIcon name="chevron-down" size={14} />
      </div>
      {error && (
        <span
          id="workspace-selector-feedback"
          role={items.length ? 'status' : 'alert'}
          className="workspace-select-error"
        >
          {error}
        </span>
      )}
      {error && !loading && !busy && (
        <button
          type="button"
          className="workspace-selector-retry"
          onClick={() => setReloadKey((key) => key + 1)}
        >
          Retry workspace loading
        </button>
      )}
      {activeItem?.role && (
        <span className="workspace-select-role">{activeItem.role}</span>
      )}
    </div>
  );
}

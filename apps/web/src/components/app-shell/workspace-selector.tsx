'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShellIcon } from './icons';

type WorkspaceOption = { workspace_id: string; role: string; workspaces: { id: string; name: string; kind: string } | null };

export function WorkspaceSelector() {
  const router = useRouter();
  const [items, setItems] = useState<WorkspaceOption[]>([]);
  const [active, setActive] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [workspacesResponse, activeResponse] = await Promise.all([
          fetch('/api/workspaces', { credentials: 'same-origin' }),
          fetch('/api/workspaces/active', { credentials: 'same-origin' }),
        ]);
        const [workspacesData, activeData] = await Promise.all([workspacesResponse.json(), activeResponse.json()]);
        if (!workspacesResponse.ok) throw new Error(workspacesData.error || 'Could not load workspaces');
        if (!activeResponse.ok) throw new Error(activeData.error || 'Could not load active workspace');
        if (!mounted) return;
        const available: WorkspaceOption[] = workspacesData.workspaces || [];
        setItems(available);
        setActive(activeData.activeWorkspaceId || available[0]?.workspace_id || '');
      } catch (cause) {
        if (mounted) setError(cause instanceof Error ? cause.message : 'Workspace loading failed');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => { mounted = false; };
  }, []);

  async function switchWorkspace(workspaceId: string) {
    if (!workspaceId || workspaceId === active) return;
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
      if (!response.ok) throw new Error(data.error || 'Workspace switch failed');
      setActive(data.activeWorkspaceId);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Workspace switch failed');
    } finally {
      setBusy(false);
    }
  }

  const activeItem = items.find(item => item.workspace_id === active);
  return <div className="workspace-select-wrap">
    <label className="workspace-select-label" htmlFor="active-workspace">Workspace</label>
    <div className="workspace-select-control">
      <ShellIcon name="building" size={16} />
      <select id="active-workspace" aria-label="Active workspace" value={active} disabled={loading || busy || !items.length} onChange={event => void switchWorkspace(event.target.value)}>
        {loading && <option value="">Loading workspaces…</option>}
        {!loading && !items.length && <option value="">No available workspaces</option>}
        {items.map(item => <option key={item.workspace_id} value={item.workspace_id}>{item.workspaces?.name || 'Workspace'}{item.workspaces?.kind === 'personal' ? ' · Personal' : ''}</option>)}
      </select>
      <ShellIcon name="chevron-down" size={14} />
    </div>
    {error && <span role="alert" className="workspace-select-error">{error}</span>}
    {activeItem?.role && <span className="workspace-select-role">{activeItem.role}</span>}
  </div>;
}

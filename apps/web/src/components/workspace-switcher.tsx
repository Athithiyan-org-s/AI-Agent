'use client';
import { useEffect, useState } from 'react';
type Item = { workspace_id: string; role: string; workspaces: { id: string; name: string; kind: string } | null };
export function WorkspaceSwitcher() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([fetch('/api/workspaces'), fetch('/api/workspaces/active')]).then(async ([w, a]) => {
      const wd = await w.json(), ad = await a.json();
      if (!w.ok || !a.ok) throw new Error(wd.error || ad.error || 'Workspace loading failed');
      setItems(wd.workspaces || []); setActive(ad.activeWorkspaceId || wd.workspaces?.[0]?.workspace_id || '');
    }).catch(e => setError(e instanceof Error ? e.message : 'Workspace loading failed'));
  }, []);
  async function switchWorkspace(id: string) {
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/workspaces/active', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ workspaceId: id }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      setActive(data.activeWorkspaceId); location.reload();
    } catch (e) { setError(e instanceof Error ? e.message : 'Switch failed'); }
    finally { setBusy(false); }
  }
  return <label className="workspace-switcher">Workspace<select aria-label="Active workspace" value={active} disabled={busy || !items.length} onChange={e => switchWorkspace(e.target.value)}>{items.map(item => <option key={item.workspace_id} value={item.workspace_id}>{item.workspaces?.name || 'Workspace'} · {item.workspaces?.kind || 'unknown'}</option>)}</select>{error && <span role="alert">{error}</span>}</label>;
}

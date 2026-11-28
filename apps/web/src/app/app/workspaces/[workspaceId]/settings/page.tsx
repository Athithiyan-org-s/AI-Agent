'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type Workspace = { id: string; name: string; kind: 'personal' | 'organization' };
type Organization = { name: string; slug: string } | null;
export default function WorkspaceSettings({ params }: { params: Promise<{ workspaceId: string }> }) {
  const [id, setId] = useState('');
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [organization, setOrganization] = useState<Organization>(null);
  const [workspaceName, setWorkspaceName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [slug, setSlug] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { params.then(p => setId(p.workspaceId)); }, [params]);
  useEffect(() => {
    if (!id) return;
    fetch('/api/workspaces/' + id).then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setWorkspace(d.workspace); setWorkspaceName(d.workspace.name); setOrganization(d.organization);
      setOrganizationName(d.organization?.name || ''); setSlug(d.organization?.slug || '');
    }).catch(e => setError(e instanceof Error ? e.message : 'Load failed'));
  }, [id]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const body: Record<string, string> = { workspaceName };
      if (workspace?.kind === 'organization') { body.organizationName = organizationName; body.organizationSlug = slug; }
      const r = await fetch('/api/workspaces/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      setMessage('Workspace settings saved.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setBusy(false); }
  }
  return <main className="app-shell"><header className="app-header"><Link href={'/app/workspaces/' + id + '/team'}>← Team</Link><Link href="/app">Dashboard</Link></header><section className="dashboard"><h1>Workspace settings</h1><form className="auth-form dashboard-card" onSubmit={save}><label>Workspace name<input value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} required maxLength={160}/></label>{workspace?.kind === 'organization' && <><label>Organization name<input value={organizationName} onChange={e => setOrganizationName(e.target.value)} required maxLength={160}/></label><label>Organization slug<input value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g,''))} pattern="[a-z0-9]+(-[a-z0-9]+)*" minLength={2} maxLength={80} required/></label></>}<button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></form>{message && <p role="status" className="notice success">{message}</p>}{error && <p role="alert" className="notice error">{error}</p>}</section></main>;
}

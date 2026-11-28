'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

type Member = { user_id: string; role: string; status: string };
type Invitation = { id: string; invited_email: string; role: string; expires_at: string };

export default function Team({ params }: { params: Promise<{ workspaceId: string }> }) {
  const [workspaceId, setWorkspaceId] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => { params.then(p => setWorkspaceId(p.workspaceId)); }, [params]);
  useEffect(() => {
    if (!workspaceId) return;
    Promise.all([
      fetch('/api/workspaces/' + workspaceId + '/members'),
      fetch('/api/workspaces/' + workspaceId + '/invitations'),
    ]).then(async ([memberResponse, inviteResponse]) => {
      const memberData = await memberResponse.json();
      const inviteData = await inviteResponse.json();
      if (!memberResponse.ok) throw new Error(memberData.error);
      setMembers(memberData.members || []);
      if (inviteResponse.ok) setInvitations(inviteData.invitations || []);
    }).catch(cause => setError(cause instanceof Error ? cause.message : 'Could not load team'));
  }, [workspaceId]);

  async function invite(event: React.FormEvent) {
    event.preventDefault(); setError(''); setMessage(''); setBusyId('create');
    try {
      const response = await fetch('/api/workspaces/' + workspaceId + '/invitations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, role }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage(data.delivery === 'sent' ? 'Invitation email sent.' : 'Invitation created; email delivery is not configured.');
      setPreview(data.developmentPreviewUrl || '');
      setEmail('');
      setInvitations(current => [data.invitation, ...current]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Invitation failed'); }
    finally { setBusyId(''); }
  }

  async function updateRole(userId: string, newRole: string) {
    setError('');
    const response = await fetch('/api/workspaces/' + workspaceId + '/members', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, role: newRole }),
    });
    const data = await response.json();
    if (!response.ok) { setError(data.error); return; }
    setMembers(current => current.map(member => member.user_id === userId ? { ...member, role: newRole } : member));
  }

  async function removeMember(userId: string) {
    if (!confirm('Remove this workspace member?')) return;
    const response = await fetch('/api/workspaces/' + workspaceId + '/members', {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId }),
    });
    const data = await response.json();
    if (!response.ok) { setError(data.error); return; }
    setMembers(current => current.filter(member => member.user_id !== userId));
  }

  async function revoke(id: string) {
    const response = await fetch('/api/workspaces/' + workspaceId + '/invitations/' + id, { method: 'PATCH' });
    const data = await response.json();
    if (!response.ok) { setError(data.error); return; }
    setInvitations(current => current.filter(invitation => invitation.id !== id));
  }

  async function resend(invitation: Invitation) {
    setError(''); setMessage(''); setBusyId(invitation.id);
    try {
      const response = await fetch('/api/workspaces/' + workspaceId + '/invitations/' + invitation.id + '/resend', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setMessage(data.delivery === 'sent' ? 'Invitation resent.' : 'Invitation token rotated. Email is not configured.');
      setPreview(data.developmentPreviewUrl || '');
      setInvitations(current => current.map(item => item.id === invitation.id ? { ...item, expires_at: data.expiresAt || item.expires_at } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Resend failed'); }
    finally { setBusyId(''); }
  }

  return <main className="app-shell"><header className="app-header"><Link href="/app/workspaces">← Workspaces</Link><Link href="/app">Dashboard</Link><Link href={"/app/workspaces/"+workspaceId+"/settings"}>Settings</Link></header><section className="dashboard">
    <h1>Workspace team</h1><p className="muted">Database policies authorize every action.</p>
    <article className="dashboard-card"><h2>Members</h2>{members.map(member => <div className="workspace-row" key={member.user_id}><div><strong>{member.user_id.slice(0, 8)}…</strong><p>{member.status}</p></div><select aria-label={'Role ' + member.user_id} value={member.role} onChange={event => updateRole(member.user_id, event.target.value)} disabled={member.role === 'owner'}><option value="admin">Admin</option><option value="manager">Manager</option><option value="member">Member</option><option value="viewer">Viewer</option></select><button className="secondary" disabled={member.role === 'owner'} onClick={() => removeMember(member.user_id)}>Remove</button></div>)}</article>
    <article className="dashboard-card"><h2>Invite teammate</h2><form className="auth-form" onSubmit={invite}><label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><label>Role<select value={role} onChange={event => setRole(event.target.value)}><option value="member">Member</option><option value="viewer">Viewer</option><option value="manager">Manager</option><option value="admin">Admin</option></select></label><button className="primary" disabled={busyId === 'create'}>{busyId === 'create' ? 'Sending…' : 'Create invitation'}</button></form>{preview && <p>Development preview: <a href={preview}>Open invitation link</a></p>}</article>
    <article className="dashboard-card"><h2>Pending invitations</h2>{invitations.map(invitation => <div className="workspace-row" key={invitation.id}><div><strong>{invitation.invited_email}</strong><p>{invitation.role} · expires {new Date(invitation.expires_at).toLocaleDateString()}</p></div><button className="secondary" disabled={busyId === invitation.id} onClick={() => resend(invitation)}>{busyId === invitation.id ? 'Sending…' : 'Resend'}</button><button className="secondary" onClick={() => revoke(invitation.id)}>Revoke</button></div>)}{!invitations.length && <p>No pending invitations visible.</p>}</article>
    {message && <p role="status" className="notice success">{message}</p>}{error && <p role="alert" className="notice error">{error}</p>}
  </section></main>;
}

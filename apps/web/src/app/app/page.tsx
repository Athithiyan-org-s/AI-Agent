import Link from 'next/link';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/server/supabase/server';

export default async function Dashboard() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const cookieStore = await cookies();
  const selectedWorkspace = cookieStore.get('active-workspace')?.value;
  const { data: profile } = await supabase.from('profiles').select('display_name').eq('user_id', user.id).maybeSingle();
  const { data: memberships } = await supabase.from('workspace_members').select('workspace_id,role').eq('user_id', user.id).eq('status', 'active');
  const workspaceIds = (memberships || []).map(member => member.workspace_id);
  const { data: workspaces } = workspaceIds.length ? await supabase.from('workspaces').select('id,name,kind').in('id', workspaceIds) : { data: [] };
  const current = (memberships || []).find(member => member.workspace_id === selectedWorkspace) || memberships?.[0];
  const workspace = (workspaces || []).find(item => item.id === current?.workspace_id);
  const displayName = profile?.display_name || user.email?.split('@')[0] || 'there';
  return <section className="dashboard-content">
    <div className="dashboard-welcome"><p className="muted">Your workspace overview</p><h2>Welcome back, {displayName}</h2><p>Manage your workspace foundation while AI capabilities are being built.</p></div>
    <div className="dashboard-grid">
      <article className="dashboard-card"><div className="card-icon"><span>⌂</span></div><h2>Active workspace</h2><strong>{workspace?.name || 'No workspace selected'}</strong><p className="muted">{current?.role || 'Membership unavailable'}{workspace?.kind ? ' · ' + workspace.kind : ''}</p><Link href="/app/workspaces">Manage workspaces <span aria-hidden>→</span></Link></article>
      <article className="dashboard-card"><div className="card-icon"><span>◎</span></div><h2>Account profile</h2><strong>{user.email}</strong><p className="muted">{user.email_confirmed_at ? 'Verified email account' : 'Verification pending'}</p><Link href="/app/profile">Edit profile <span aria-hidden>→</span></Link></article>
      <article className="dashboard-card"><div className="card-icon"><span>♧</span></div><h2>Team & access</h2><p>Manage membership, roles, and workspace invitations.</p><Link href="/app/workspaces">Workspace team <span aria-hidden>→</span></Link></article>
    </div>
    <div className="dashboard-next"><div><p className="page-eyebrow">Building next</p><h2>AI capabilities are on the roadmap</h2><p>Provider connections, chat, agents, workflows, and knowledge tools will appear as each module is implemented and verified.</p></div><Link className="button-secondary" href="/app/chat">Explore roadmap modules</Link></div>
  </section>;
}

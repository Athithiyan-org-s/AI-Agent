import Link from 'next/link';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/server/supabase/server';

export default async function Dashboard() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const cookieStore = await cookies();
  const selectedWorkspace = cookieStore.get('active-workspace')?.value;
  const { data: profile, error: profileError } = await Promise.resolve(
    supabase
      .from('profiles')
      .select('display_name')
      .eq('user_id', user.id)
      .maybeSingle(),
  ).catch(() => ({ data: null, error: true }));
  const { data: memberships, error: membershipError } = await Promise.resolve(
    supabase
      .from('workspace_members')
      .select('workspace_id,role')
      .eq('user_id', user.id)
      .eq('status', 'active'),
  ).catch(() => ({ data: null, error: true }));
  const workspaceIds = (memberships || []).map((member) => member.workspace_id);
  const { data: workspaces, error: workspaceError } = workspaceIds.length
    ? await Promise.resolve(
        supabase
          .from('workspaces')
          .select('id,name,kind')
          .in('id', workspaceIds),
      ).catch(() => ({ data: null, error: true }))
    : { data: [], error: null };
  const dashboardReadFailed = Boolean(
    profileError || membershipError || workspaceError,
  );
  const current =
    (memberships || []).find(
      (member) => member.workspace_id === selectedWorkspace,
    ) || memberships?.[0];
  const workspace = (workspaces || []).find(
    (item) => item.id === current?.workspace_id,
  );
  const displayName =
    profile?.display_name || user.email?.split('@')[0] || 'there';

  return (
    <section className="dashboard-content">
      {dashboardReadFailed && (
        <div className="feedback feedback-error" role="alert">
          <strong>Some dashboard details could not be loaded.</strong>
          <p>
            Your account is still available. Refresh the page to retry the
            workspace and profile summary.
          </p>
          <Link href="/app">Refresh dashboard</Link>
        </div>
      )}
      <div className="dashboard-welcome">
        <p className="muted">Your workspace overview</p>
        <h2>Welcome back, {displayName}</h2>
        <p>
          Start with the account and workspace tools that are available today.
          AI features will be introduced as they are implemented and verified.
        </p>
      </div>

      <section
        aria-labelledby="dashboard-available-heading"
        className="dashboard-section"
      >
        <div className="dashboard-section-heading">
          <div>
            <p className="page-eyebrow">Available now</p>
            <h2 id="dashboard-available-heading">Your workspace foundation</h2>
          </div>
        </div>
        <div className="dashboard-grid">
          <article className="dashboard-card">
            <div className="card-icon" aria-hidden="true">
              <span>⌂</span>
            </div>
            <h3>Workspace</h3>
            <strong>{workspace?.name || 'No workspace selected'}</strong>
            <p className="muted">
              {current?.role || 'Membership unavailable'}
              {workspace?.kind ? ' · ' + workspace.kind : ''}
            </p>
            <Link href="/app/workspaces">
              Manage workspaces <span aria-hidden>→</span>
            </Link>
          </article>
          <article className="dashboard-card">
            <div className="card-icon" aria-hidden="true">
              <span>◎</span>
            </div>
            <h3>Account profile</h3>
            <strong>{user.email || 'Account email unavailable'}</strong>
            <p className="muted">
              {user.email_confirmed_at
                ? 'Verified email account'
                : 'Verification pending'}
            </p>
            <Link href="/app/profile">
              Edit profile <span aria-hidden>→</span>
            </Link>
          </article>
          <article className="dashboard-card">
            <div className="card-icon" aria-hidden="true">
              <span>♧</span>
            </div>
            <h3>Team & access</h3>
            <p>Manage workspace members, roles, and invitations.</p>
            <Link
              href={
                workspace
                  ? `/app/workspaces/${workspace.id}/team`
                  : '/app/workspaces'
              }
            >
              {workspace ? 'Manage team' : 'Choose a workspace'}{' '}
              <span aria-hidden>→</span>
            </Link>
          </article>
        </div>
      </section>

      <section
        aria-labelledby="dashboard-next-heading"
        className="dashboard-next"
      >
        <div>
          <p className="page-eyebrow">In development</p>
          <h2 id="dashboard-next-heading">
            AI capabilities are planned—not active yet
          </h2>
          <p>
            Chat, model selection, agent runtime, workflows, knowledge and
            integrations will be enabled as their roadmap phases ship. These
            links currently open informational placeholders, not working AI
            tools.
          </p>
        </div>
        <Link className="button-secondary" href="/app/agents">
          View planned capabilities
        </Link>
      </section>
    </section>
  );
}

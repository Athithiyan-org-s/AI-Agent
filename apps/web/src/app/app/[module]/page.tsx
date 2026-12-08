import Link from 'next/link';
import IntegrationsWorkspace from '@/components/app-shell/integrations-workspace';
import ApprovalWorkspace from '@/components/app-shell/approval-workspace';
import {approvalsAvailable} from '@/server/ai/python-approvals';
import WorkflowWorkspace from '@/components/app-shell/workflow-workspace';
import {workflowsAvailable,schedulesAvailable} from '@/server/ai/python-workflows';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { offlineUiEnabled } from '@/server/ai/python-offline';
import { knowledgeMode } from '@/server/ai/python-knowledge';
import { geminiChatAvailable, geminiContextAvailable } from '@/server/ai/python-gemini-chat';
import GeminiContextWorkspace from '@/components/app-shell/gemini-context-workspace';
import GeminiWorkspace from '@/components/app-shell/gemini-workspace';
import GeminiAgentWorkspace from '@/components/app-shell/gemini-agent-workspace';
import { localMode } from '@/server/ai/python-local';
import LocalWorkspace from '@/components/app-shell/local-workspace';
import ProductivityWorkspace from '@/components/app-shell/productivity-workspace';
import { pythonModuleMembership } from '@/server/workspaces/python-active-workspace';
import KnowledgeWorkspace from '@/components/app-shell/knowledge-workspace';
import AgentWorkspace from '@/components/app-shell/agent-workspace';
import OfflineWorkspace from '@/components/app-shell/offline-workspace';
import { navigationItems } from '@/components/app-shell/routes';

export default async function ModulePlaceholder({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const mode = module === 'knowledge' ? knowledgeMode() : null;
  const gemini = (module === 'chat' || module === 'compare') && geminiChatAvailable();
  const geminiAgent = ['agents', 'agent-teams', 'gemini-agents'].includes(module) && geminiChatAvailable();
  const geminiContext = module === 'gemini-context' && geminiContextAvailable();
  const task = module === 'research' || module === 'coding' || module === 'documents' || module === 'data' ? module : null;
  const local = (task || ['chat', 'agents', 'agent-teams', 'local-ai'].includes(module))
    ? localMode() : null;
  const workflow=module==='workflows'&&workflowsAvailable();
  const approvals=module==='approvals'&&approvalsAvailable();
  const integrations=module==='integrations';
  if (
    mode || gemini || geminiAgent || geminiContext || workflow || approvals || integrations || local ||
    ((module === 'chat' || module === 'compare' || module === 'agents') &&
      offlineUiEnabled())
  ) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email_confirmed_at) return null;
    const store = await cookies();
    const active = store.get('active-workspace')?.value;
    const python = await pythonModuleMembership(supabase, user.id, active);
    const { member, error } = python ?? (await (async () => {
      const { data: memberships, error } = await supabase
        .from('workspace_members')
        .select('workspace_id,role')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('workspace_id');
      return {
        member: memberships?.find((m) => m.workspace_id === active) ?? memberships?.[0] ?? null,
        error: Boolean(error),
      };
    })());
    if (
      error ||
      !member ||
      (member.role === 'viewer' && module !== 'knowledge' && !approvals)
    )
      return <p role="alert">An active writable workspace is required.</p>;
    if(integrations)return <IntegrationsWorkspace key={member.workspace_id} workspaceId={member.workspace_id} local={Boolean(localMode())} gemini={process.env.PYTHON_GEMINI_BYOK_ENABLED==='true'} workflows={workflowsAvailable()} approvals={approvalsAvailable()}/>;
    if(approvals)return <ApprovalWorkspace key={member.workspace_id} workspaceId={member.workspace_id} actorId={user.id} role={member.role}/>;
    if(workflow)return <WorkflowWorkspace key={member.workspace_id} workspaceId={member.workspace_id} schedules={schedulesAvailable()}/>;
    if (geminiContext)
      return <GeminiContextWorkspace key={member.workspace_id} workspaceId={member.workspace_id} />;
    if (geminiAgent)
      return <>
        <GeminiAgentWorkspace key={member.workspace_id} workspaceId={member.workspace_id} />
        {geminiContextAvailable() && <Link href="/app/gemini-context">Preview private context for a new agent draft</Link>}
        {local && <Link href="/app/local-ai">Open local AI separately</Link>}
      </>;
    if (gemini)
      return <>
        <GeminiWorkspace key={member.workspace_id + module} workspaceId={member.workspace_id} compare={module === 'compare'} />
        {module === 'chat' && geminiContextAvailable() && <Link href="/app/gemini-context">Preview private context for a new request</Link>}
        {local && <Link href="/app/local-ai">Open local AI separately</Link>}
      </>;
    if (task && local) return <ProductivityWorkspace key={member.workspace_id+task} workspaceId={member.workspace_id} task={task} semantic={local.semantic}/>;
    if (local && !offlineUiEnabled())
      return <LocalWorkspace key={member.workspace_id + module} workspaceId={member.workspace_id}
        mode={module === 'agents' || module === 'agent-teams' ? 'team' : 'chat'}
        durable={local.durable} semantic={local.semantic} />;
    if (module === 'agents')
      return (
        <AgentWorkspace
          key={member.workspace_id}
          workspaceId={member.workspace_id}
        />
      );
    if (module === 'knowledge')
      return (
        <KnowledgeWorkspace
          key={member.workspace_id}
          workspaceId={member.workspace_id}
          canWrite={member.role !== 'viewer'}
          semantic={mode === 'semantic'}
        />
      );
    return (
      <OfflineWorkspace
        key={member.workspace_id + module}
        workspaceId={member.workspace_id}
        compare={module === 'compare'}
      />
    );
  }
  const route = '/app/' + module;
  const item = navigationItems.find((entry) => entry.href === route);
  const title =
    item?.label ||
    module
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  const description =
    item?.description ||
    'This workspace module is planned for a later implementation phase.';
  const phaseOwner = item?.phaseOwner;

  return (
    <section
      className="placeholder-page"
      aria-labelledby="module-placeholder-title"
    >
      <div className="placeholder-illustration" aria-hidden="true">
        <span>✦</span>
      </div>
      <p className="placeholder-kicker">
        Planned capability{phaseOwner ? ' · ' + phaseOwner : ''}
      </p>
      <h2 id="module-placeholder-title">{title} is not available yet</h2>
      <p>
        {description}. This is an informational placeholder only. It does not
        execute, save, connect, or display simulated records.
      </p>
      <div className="feedback" role="note">
        <strong>Implementation status</strong>
        <p>
          {phaseOwner
            ? 'Owned by ' + phaseOwner + ' in the platform roadmap.'
            : 'This module has not been assigned an implementation phase in the navigation roadmap.'}{' '}
          The page will become interactive after its underlying capability and
          verification work are complete.
        </p>
      </div>
      <div className="placeholder-actions">
        <Link className="button-secondary" href="/app">
          Return to dashboard
        </Link>
        <Link className="button-primary" href="/app/workspaces">
          Manage workspaces
        </Link>
      </div>
    </section>
  );
}

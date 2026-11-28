import { redirect } from 'next/navigation';
import { getActiveWorkspaceId } from '@/server/workspaces/active-workspace';

export default async function WorkspaceSettingsIndex() {
  const workspaceId = await getActiveWorkspaceId();
  if (!workspaceId) redirect('/app/workspaces');
  redirect('/app/workspaces/' + workspaceId + '/settings');
}

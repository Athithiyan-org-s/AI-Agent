import { getActiveWorkspaceId } from '@/server/workspaces/active-workspace';
import GeminiConnectionForm from './gemini-connection-form';

export default async function AISettingsPage() {
  const workspace = await getActiveWorkspaceId();
  if (!workspace)
    return <p role="status">Select an active workspace to connect Gemini.</p>;
  return <GeminiConnectionForm key={workspace} workspaceId={workspace} />;
}

// Retained UI availability only. Python authenticates every knowledge
// command and owns all ingestion, retrieval, retention and memory policy.
import 'server-only';
import { offlineUiEnabled } from './python-offline';

function localOrigin(value: string | undefined) {
  try {
    const url = new URL(value ?? '');
    return (
      url.protocol === 'http:' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
      !!url.port &&
      !url.username &&
      !url.password &&
      url.pathname === '/' &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function knowledgeMode(): 'disposable' | 'semantic' | null {
  if (offlineUiEnabled()) return 'disposable';
  // Do not make Chat, Compare or Agent Studio available by enabling
  // semantic knowledge. This adapter supports the local stack only.
  if (
    process.env.PYTHON_SEMANTIC_KNOWLEDGE_ENABLED === 'true' &&
    process.env.PYTHON_OFFLINE_EXECUTION_ENABLED !== 'true' &&
    localOrigin(process.env.NEXT_PUBLIC_APP_URL) &&
    localOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    localOrigin(process.env.PYTHON_CORE_URL)
  )
    return 'semantic';
  return null;
}

'use client';
import Link from 'next/link';
import {useCallback,useEffect,useRef,useState} from 'react';
import {localStatus,type LocalStatus} from '@/lib/local-status';
export default function IntegrationsWorkspace({workspaceId,local,gemini,workflows,approvals}:{workspaceId:string;local:boolean;gemini:boolean;workflows:boolean;approvals:boolean}){
  const [status,setStatus]=useState<LocalStatus|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const request=useRef<AbortController|null>(null);
  const load=useCallback(async(fresh=false)=>{
    if(!local||request.current)return;
    const controller=new AbortController();request.current=controller;setBusy(true);setMessage('');
    try{
      const query=new URLSearchParams({workspace_id:workspaceId,fresh:fresh?'true':'false'});
      const response=await fetch('/api/ai/local-status?'+query,{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error();
      const row=localStatus.parse((await response.json()).data);
      if(row.workspace_id!==workspaceId)throw Error();
      if(!controller.signal.aborted)setStatus(row);
    }catch{if(!controller.signal.aborted){setStatus(null);setMessage('Local health could not be confirmed.');}}
    finally{if(request.current===controller){request.current=null;setBusy(false);}}
  },[workspaceId,local]);
  useEffect(()=>{void load();return()=>{request.current?.abort();request.current=null;};},[load]);
  return <section aria-label="Integration settings">
    <h2>Integrations</h2>
    <p>Only explicitly supported connections are available. There is no arbitrary connector installation or paid fallback.</p>
    <article className="feedback"><h3>Google Gemini</h3>
      <p>{gemini?'Workspace connection settings enabled. Credential verification and inference eligibility are separate.':'Connection settings disabled.'}</p>
      {gemini&&<Link href="/app/ai-settings">Manage your Gemini API key</Link>}
    </article>
    <article className="feedback"><h3>Local inference</h3>
      <p>{local?'Configured for local-only use.':'Disabled in this environment.'}</p>
      {local&&<><button disabled={busy} onClick={()=>void load(true)}>{busy?'Checking…':'Refresh local health'}</button>
        <p role="status">{message|| (status?'Listener: '+status.state:'Health not yet available.')}</p>
        {status&&<p>Observed {new Date(status.observed_at_ms).toLocaleTimeString()} · {status.cached?'Short-lived display cache':'Live observation'}</p>}
        {status&&<p>Durable runs: {status.durable_configured?'configured':'disabled'} · Semantic retrieval: {status.semantic_configured?'configured':'disabled'}</p>}
        <p>Listener readiness is not proof of generation, worker readiness or GPU compatibility.</p>
        <Link href="/app/local-ai">Open local AI</Link>
      </>}
    </article>
    <article className="feedback"><h3>Local tool workflows</h3><p>{workflows?'Configured':'Disabled'}</p>{workflows&&<Link href="/app/workflows">Manage workflows</Link>}</article>
    <article className="feedback"><h3>Document sharing policy</h3><p>{approvals?'Configured':'Disabled'}</p>{approvals&&<Link href="/app/approvals">Manage approvals</Link>}</article>
  </section>;
}

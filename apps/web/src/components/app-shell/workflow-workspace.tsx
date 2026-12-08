'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {z} from 'zod';
import {planSchema,toolNames,workflowRun,workflowSchedule,cancelStatus,type WorkflowNode,type WorkflowRun,type WorkflowSchedule,type WorkflowCommand,type ScheduleCommand} from '@/lib/workflows';

type Draft={key:string;tool:WorkflowNode['tool'];source:string;input:string};
async function call(command:WorkflowCommand|ScheduleCommand,schedule=false):Promise<unknown>{
  const response=await fetch(schedule?'/api/ai/workflow-schedules':'/api/ai/workflows',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command),cache:'no-store',signal:AbortSignal.timeout(17000)
  });
  if(!response.ok)throw Error('Operation not confirmed. Refresh before retrying.');
  return z.object({data:z.unknown()}).parse(await response.json()).data;
}
const terminal=new Set(['succeeded','failed','cancelled','reconciliation_required']);
export default function WorkflowWorkspace({workspaceId,schedules}:{workspaceId:string;schedules:boolean}){
  const [nodes,setNodes]=useState<Draft[]>([{key:'first',tool:'text_stats',source:'',input:''}]);
  const [runs,setRuns]=useState<WorkflowRun[]>([]);
  const [saved,setSaved]=useState<WorkflowSchedule[]>([]);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [title,setTitle]=useState('');
  const [trigger,setTrigger]=useState<'interval'|'webhook'>('interval');
  const [minutes,setMinutes]=useState(60);
  const [maxRuns,setMaxRuns]=useState(10);
  const [consent,setConsent]=useState(false);
  const counter=useRef(1);
  const mutation=useRef(false);
  const pending=useRef<{command:WorkflowCommand|ScheduleCommand;schedule:boolean}|null>(null);
  const scope={workspace_id:workspaceId};
  const refresh=useCallback(async()=>{
    const data=await call({operation:'list',workspace_id:workspaceId});
    setRuns(z.array(workflowRun).max(10).parse(data));
    if(schedules)setSaved(z.array(workflowSchedule).max(20).parse(await call({operation:'list',workspace_id:workspaceId},true)));
  },[workspaceId,schedules]);
  useEffect(()=>{
    let active=true;
    const load=async()=>{if(mutation.current)return;try{await refresh();}catch{if(active)setNotice('Could not load workflow history.');}};
    void load();
    const timer=setInterval(()=>void load(),5000);
    return()=>{active=false;clearInterval(timer);};
  },[refresh]);
  const [unconfirmed,setUnconfirmed]=useState(false);
  const runCommand=async(command:WorkflowCommand|ScheduleCommand,schedule=false)=>{
    if(mutation.current)return;
    mutation.current=true;setBusy(true);setNotice('');
    pending.current={command,schedule};
    setUnconfirmed(false);
    try{
      const result=await call(command,schedule);
      if(command.operation==='cancel')cancelStatus.parse(result);
      else if(schedule&&command.operation!=='trigger')workflowSchedule.parse(result);
      else workflowRun.parse(result);
      pending.current=null;setConsent(false);setNotice('Operation confirmed.');
      try{await refresh();}catch{setNotice('Operation confirmed; history refresh unavailable.');}
    }catch{setUnconfirmed(true);setNotice('Outcome not confirmed. Refresh history or retry only the exact same request.');}
    finally{mutation.current=false;setBusy(false);}
  };
  const plan=()=>planSchema.parse(nodes.map((node,i)=>{
    const source=nodes.findIndex(n=>n.key===node.source);
    return {id:'node_'+(i+1),tool:node.tool,...(node.source?{from_node:'node_'+(source+1)}:{input:node.input})};
  }));
  const submit=(scheduled:boolean)=>{
    if(unconfirmed)return;
    try{
      const parsed=plan();
      if(scheduled){
        if(!consent||!title.trim())throw Error();
        void runCommand({...scope,operation:'create',id:crypto.randomUUID(),title:title.trim(),plan:parsed,trigger_kind:trigger,interval_minutes:trigger==='interval'?minutes:null,max_runs:maxRuns,consent:true},true);
      }else void runCommand({...scope,operation:'submit',id:crypto.randomUUID(),plan:parsed});
    }catch{setNotice('Enter a valid bounded workflow and required schedule fields.');}
  };
  const blocked=busy||unconfirmed;
  const edit=(key:string,change:Partial<Draft>)=>{setConsent(false);setNodes(old=>old.map(n=>n.key===key?{...n,...change}:n));};
  return <section aria-label="Workflow builder">
    <h2>Workflow builder</h2>
    <p>Chain up to eight local pure-tool steps. No external actions, arbitrary code or hosted model calls.</p>
    <p role="status">{notice}</p>
    {unconfirmed&&<div>
      <button disabled={busy} onClick={()=>void refresh().catch(()=>setNotice('History unavailable.'))}>Refresh history</button>
      <button disabled={busy} onClick={()=>{const p=pending.current;if(p)void runCommand(p.command,p.schedule);}}>Retry same request</button>
      <button disabled={busy} onClick={()=>{pending.current=null;setUnconfirmed(false);setNotice('Unconfirmed request dismissed. Check history before creating another.');}}>Dismiss pending request</button>
    </div>}
    <fieldset disabled={blocked}><legend>Ordered tool steps</legend>
      {nodes.map((node,i)=><fieldset key={node.key}><legend>Step {i+1}</legend>
        <label>Tool <select value={node.tool} onChange={e=>edit(node.key,{tool:e.target.value as Draft['tool']})}>{toolNames.map(t=><option key={t}>{t}</option>)}</select></label>
        <label>Input source <select value={node.source} onChange={e=>edit(node.key,{source:e.target.value})}>
          <option value="">Enter text</option>{nodes.slice(0,i).map((n,j)=><option key={n.key} value={n.key}>Step {j+1} result</option>)}
        </select></label>
        {!node.source&&<label>Input <textarea value={node.input} maxLength={8192} onChange={e=>edit(node.key,{input:e.target.value})}/></label>}
        <button disabled={nodes.length===1} onClick={()=>{setConsent(false);setNodes(old=>old.filter(n=>n.key!==node.key).map(n=>n.source===node.key?{...n,source:''}:n));}}>Remove step {i+1}</button>
      </fieldset>)}
      <button disabled={nodes.length>=8} onClick={()=>{const key='draft'+counter.current++;setConsent(false);setNodes(old=>[...old,{key,tool:'sha256',source:old[old.length-1].key,input:''}]);}}>Add step</button>
      <button onClick={()=>submit(false)}>Run workflow</button>
    </fieldset>
    {schedules&&<fieldset disabled={blocked}><legend>Schedule this immutable workflow</legend>
      <label>Title <input value={title} maxLength={120} onChange={e=>{setTitle(e.target.value);setConsent(false);}}/></label>
      <label>Trigger <select value={trigger} onChange={e=>{setTrigger(e.target.value as typeof trigger);setConsent(false);}}><option value="interval">Interval</option><option value="webhook">Authenticated event</option></select></label>
      {trigger==='interval'&&<label>Interval minutes <input type="number" min={15} max={1440} value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setConsent(false);}}/></label>}
      <label>Maximum runs <input type="number" min={1} max={100} value={maxRuns} onChange={e=>{setMaxRuns(Number(e.target.value));setConsent(false);}}/></label>
      <p>Expires after seven days. Pausing prevents future dispatch, not previously queued jobs.</p>
      <label><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Authorize these bounded recurring tool actions</label>
      <button disabled={!consent} onClick={()=>submit(true)}>Create schedule</button>
    </fieldset>}
    <h2>Recent runs</h2>
    {!runs.length&&<p>No runs yet.</p>}
    {runs.map(run=><article key={run.id}>
      <h3>{run.state}</h3><p>{run.id} · Attempt {run.attempt}/{run.max_attempts}</p>
      {run.error_code&&<p>{run.error_code}</p>}
      {run.result&&<details><summary>Node results</summary><pre>{JSON.stringify(run.result,null,2)}</pre></details>}
      {!terminal.has(run.state)&&<button disabled={blocked||run.cancel_requested} onClick={()=>void runCommand({...scope,operation:'cancel',id:run.id})}>Cancel run</button>}
    </article>)}
    {schedules&&<><h2>Schedules</h2>{saved.map(s=><article key={s.id}>
      <h3>{s.title}</h3><p>{s.state} · {s.trigger_kind} · {s.runs_created}/{s.max_runs} runs</p>
      <p>Next: {s.next_at??'Not scheduled'} · Expires: {s.expires_at}</p><p>Last outcome: {s.last_outcome??'None'}</p>
      <details><summary>Immutable plan</summary><pre>{JSON.stringify(s.plan,null,2)}</pre></details>
      {(s.state==='active'||s.state==='paused')&&<>
        <button disabled={blocked} onClick={()=>void runCommand({...scope,operation:s.state==='active'?'pause':'resume',id:s.id,revision:s.revision},true)}>{s.state==='active'?'Pause':'Resume'}</button>
        <button disabled={blocked} onClick={()=>void runCommand({...scope,operation:'revoke',id:s.id,revision:s.revision},true)}>Revoke</button>
        {s.state==='active'&&s.trigger_kind==='webhook'&&<button disabled={blocked} onClick={()=>void runCommand({...scope,operation:'trigger',id:s.id,event_id:crypto.randomUUID()},true)}>Trigger once</button>}
      </>}
    </article>)}</>}
  </section>;
}

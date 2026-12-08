'use client';
import {useEffect,useRef,useState} from 'react';
import {directResult,type DirectResult} from '@/lib/local-ai';

type Task='research'|'coding'|'documents'|'data';
const titles:Record<Task,string>={research:'Research',coding:'Coding',documents:'Documents',data:'Data analysis'};
const descriptions:Record<Task,string>={
  research:'Synthesize supplied notes and optional visible knowledge. No live web browsing.',
  coding:'Explain or draft code without running it or accessing a repository.',
  documents:'Draft, revise or summarize text. No automatic publishing or file modification.',
  data:'Profile a bounded CSV table deterministically and ask the local model to interpret the summary.',
};

export default function ProductivityWorkspace({workspaceId,task,semantic}:{workspaceId:string;task:Task;semantic:boolean}){
  const [prompt,setPrompt]=useState('');
  const [csv,setCsv]=useState('');
  const [docs,setDocs]=useState(false);
  const [memories,setMemories]=useState(false);
  const [result,setResult]=useState<DirectResult|null>(null);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const abort=useRef<AbortController|null>(null);
  useEffect(()=>()=>abort.current?.abort(),[]);
  async function submit(){
    if(abort.current)return;
    if(!prompt.trim()||new TextEncoder().encode(prompt).length>4000||
        (task==='data'&&(!csv.trim()||new TextEncoder().encode(csv).length>16384))){
      setNotice('Check the task and data byte limits.');return;
    }
    const controller=new AbortController();abort.current=controller;
    setBusy(true);setNotice('');setResult(null);
    try{
      const response=await fetch('/api/ai/local',{method:'POST',cache:'no-store',
        headers:{'Content-Type':'application/json'},signal:controller.signal,
        body:JSON.stringify({operation:'direct',workspace_id:workspaceId,mode:'chat',task,prompt,
          max_output:512,use_documents:task!=='data'&&docs,use_memories:task!=='data'&&memories,
          ...(task==='data'?{data_csv:csv}:{})})});
      if(!response.ok)throw Error();
      const parsed=directResult.parse((await response.json()).data);
      if(!controller.signal.aborted)setResult(parsed);
    }catch{
      if(!controller.signal.aborted)setNotice('Local task unavailable or not confirmed. No automatic retry or hosted fallback.');
    }finally{
      if(abort.current===controller){abort.current=null;setBusy(false);}
    }
  }
  return <section aria-label={titles[task]}>
    <h2>{titles[task]}</h2><p>{descriptions[task]}</p>
    <p>This request uses only the explicitly configured local model. Inputs and outputs are not saved as chat history.</p>
    <p role="status">{notice}</p>
    <form onSubmit={e=>{e.preventDefault();void submit();}}>
      <label>Task or question<textarea required maxLength={4000} value={prompt} disabled={busy} onChange={e=>setPrompt(e.target.value)}/></label>
      {task==='data'?<label>CSV with headers (up to 250 rows, 12 columns and 16 KiB)
        <textarea required maxLength={16384} value={csv} disabled={busy} onChange={e=>setCsv(e.target.value)}/>
      </label>:semantic&&<fieldset disabled={busy}><legend>Optional local context</legend>
        <label><input type="checkbox" checked={docs} onChange={e=>setDocs(e.target.checked)}/> Retrieve visible documents</label>
        <label><input type="checkbox" checked={memories} onChange={e=>setMemories(e.target.checked)}/> Use visible saved memories</label>
      </fieldset>}
      <button className="button-primary" disabled={busy||!prompt.trim()||(task==='data'&&!csv.trim())}>{busy?'Running…':'Run local task'}</button>
      {busy&&<button type="button" onClick={()=>{abort.current?.abort();setNotice('Cancelled waiting for the result. A running model kernel may finish locally.');}}>Cancel waiting</button>}
    </form>
    {result&&<>
      {result.data_profile&&<section><h3>Computed CSV profile</h3><p>{result.data_profile.rows} rows · {result.data_profile.columns.length} columns. Numeric-only summaries, excluding missing and other cells.</p>
        <table><thead><tr>{['Column','Missing','Numeric','Other','Min','Max','Mean'].map(s=><th key={s} scope="col">{s}</th>)}</tr></thead>
          <tbody>{result.data_profile.columns.map(c=><tr key={c.name}><th scope="row">{c.name}</th><td>{c.missing}</td><td>{c.numeric}</td><td>{c.other}</td><td>{c.minimum??'—'}</td><td>{c.maximum??'—'}</td><td>{c.mean??'—'}</td></tr>)}</tbody></table>
      </section>}
      <h3>Local model response</h3><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{result.result.text}</pre>
      <p>{result.result.completion_tokens} output tokens · No hosted provider charge</p>
      {(result.documents.length>0||result.memory_ids.length>0)&&<section><h3>Retrieved references</h3>
        {result.documents.map(d=><p key={d.document_id+d.revision+d.ordinal}>Document {d.document_id} · revision {d.revision} · excerpt {d.ordinal}</p>)}
        {result.memory_ids.map(id=><p key={id}>Memory {id}</p>)}
      </section>}
    </>}
  </section>;
}

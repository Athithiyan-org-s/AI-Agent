'use client';

import { useEffect, useRef, useState } from 'react';
import { watchRun } from '@/lib/run-events';
import { streamLocalChat } from '@/lib/local-token-stream';
import {
  localHistory, localRun, localCancel, localForget, directResult,
  type LocalRun, type LocalCommand, type DirectResult,
} from '@/lib/local-ai';

type Mode = 'chat' | 'team';
const active = (row: LocalRun) => row.state === 'queued' || row.state === 'running';

async function command(input: LocalCommand, signal?: AbortSignal) {
  const response = await fetch('/api/ai/local', {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input), cache: 'no-store', signal,
  });
  if (!response.ok) throw new Error('Local operation not confirmed');
  return (await response.json()).data as unknown;
}

function Result({ result }: { result: DirectResult['result'] }) {
  return (
    <div className="feedback">
      <h3>Local model response</h3>
      <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{result.text}</pre>
      <p>{result.completion_tokens} output tokens · No hosted provider charge</p>
      {'steps' in result && (
        <>
          <h4>Execution stages</h4>
          {result.steps.map((step) => (
            <section key={step.role}>
              <h5>{step.role}</h5>
              <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{step.text}</pre>
            </section>
          ))}
          <p>Total output tokens: {result.total_completion_tokens}</p>
        </>
      )}
    </div>
  );
}

export default function LocalWorkspace({ workspaceId, mode, durable, semantic }: {
  workspaceId: string; mode: Mode; durable: boolean; semantic: boolean;
}) {
  const [runs, setRuns] = useState<LocalRun[]>([]);
  const [prompt, setPrompt] = useState('');
  const [maximum, setMaximum] = useState(256);
  const [parent, setParent] = useState<string | null>(null);
  const [save, setSave] = useState(durable);
  const [documents, setDocuments] = useState(false);
  const [memories, setMemories] = useState(false);
  const [direct, setDirect] = useState<DirectResult | null>(null);
  const [streaming,setStreaming]=useState(false);
  const [draftOutput,setDraftOutput]=useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [reload, setReload] = useState(0);
  const inFlight = useRef(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!durable || busy) return;
    const abort = new AbortController();
    const deadline = Date.now() + 5 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const rows = localHistory.parse(await command({ operation: 'list', workspace_id: workspaceId }, abort.signal));
        if (abort.signal.aborted) return;
        setRuns(rows);
        setParent((current) => current && rows.some((row) => row.id === current && row.mode === 'chat' && row.state === 'succeeded') ? current : null);
        const pending = rows.find(active);
        if (pending && Date.now() < deadline) {
          await watchRun('/api/ai/local', workspaceId, pending, (raw) => localRun.parse(raw),
            (row) => {
              if (!abort.signal.aborted)
                setRuns((previous) => previous.map((entry) => entry.id === row.id ? row : entry));
            }, abort.signal);
          if (!abort.signal.aborted && Date.now() < deadline) timer = setTimeout(read, 1000);
        }
      } catch {
        if (!abort.signal.aborted) {
          setRuns([]); setParent(null);
          setNotice('History unavailable. Refresh before submitting again.');
        }
      }
    }
    void read();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [workspaceId, durable, busy, reload]);

  async function send(input: LocalCommand) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setNotice('');
    const abort = new AbortController();
    controller.current = abort;
    try {
      const raw = await command(input, abort.signal);
      if (abort.signal.aborted) return;
      if (input.operation === 'direct') {
        setDirect(directResult.parse(raw));
      } else if (input.operation === 'cancel') {
        localCancel.parse(raw);
      } else if (input.operation === 'forget') {
        if (!localForget.parse(raw).removed) throw new Error('Not removed');
        setRuns((previous) => previous.filter((row) => row.id !== input.id));
        if (parent === input.id) setParent(null);
      } else {
        const row = localRun.parse(raw);
        setRuns((previous) => [row, ...previous.filter((entry) => entry.id !== row.id)].slice(0, 10));
        setPrompt(''); setParent(null);
      }
    } catch {
      if (!abort.signal.aborted) setNotice('Operation not confirmed. Refresh before submitting again. No automatic retry.');
    } finally {
      if (controller.current === abort) controller.current = null;
      inFlight.current = false;
      if (!abort.signal.aborted) setBusy(false);
    }
  }

  async function sendStream(){
    if(inFlight.current)return;
    inFlight.current=true;
    setBusy(true);setStreaming(true);setNotice('');setDraftOutput('');
    const abort=new AbortController();
    controller.current=abort;
    try{
      const result=await streamLocalChat({workspace_id:workspaceId,request_id:crypto.randomUUID(),
        prompt,max_output:maximum},abort.signal,value=>{if(!abort.signal.aborted)setDraftOutput(value);});
      if(!abort.signal.aborted)setDirect({result,documents:[],memory_ids:[]});
    }catch{
      if(!abort.signal.aborted)setNotice('Stream interrupted. Partial output discarded. No automatic retry.');
    }finally{
      if(controller.current===abort){
        controller.current=null;
        setStreaming(false);setDraftOutput('');setBusy(false);
        if(abort.signal.aborted)setNotice('Local stream cancelled. No automatic retry.');
      }
      inFlight.current=false;
    }
  }

  const limit = mode === 'team' ? 2000 : save ? 4000 : 8000;
  return (
    <section aria-label={mode === 'team' ? 'Local Agent Studio' : 'Local AI chat'}>
      <h2>{mode === 'team' ? 'Local Agent Studio' : 'Local AI chat'}</h2>
      <p>{mode === 'team' ? 'Execute a bounded draft, review and finalization plan on the configured local model.' : 'Chat with the configured local model.'} No hosted inference is used.</p>
      {notice && <p role="alert">{notice}</p>}
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!prompt.trim() || new TextEncoder().encode(prompt).length > limit ||
            !Number.isInteger(maximum) || maximum < 1 || maximum > 512) {
          setNotice('Check the prompt byte limit and token limit.'); return;
        }
        setDirect(null);
        if (save && durable) {
          void send({ operation: 'submit', workspace_id: workspaceId,
            id: crypto.randomUUID(), mode, prompt, max_output: maximum, parent_id: parent });
        } else if (mode === 'chat' && !documents && !memories) {
          void sendStream();
        } else {
          void send({ operation: 'direct', workspace_id: workspaceId,
            mode, prompt, max_output: maximum, use_documents: documents, use_memories: memories });
        }
      }}>
        {durable && <label><input type="checkbox" checked={save} disabled={busy}
          onChange={(event) => { setSave(event.target.checked); setParent(null); setDocuments(false); setMemories(false); }} /> Save as a durable local run</label>}
        {parent && <p>Continuing one saved turn. <button type="button" disabled={busy} onClick={() => setParent(null)}>Start new chat</button></p>}
        <label>{mode === 'team' ? 'Agent task' : 'Message'}
          <textarea required maxLength={limit} value={prompt} onChange={(event) => setPrompt(event.target.value)} disabled={busy} />
        </label>
        <p>Maximum {limit.toLocaleString()} UTF-8 bytes.</p>
        <label>Output token limit<input type="number" min={1} max={512} step={1} required value={maximum} onChange={(event) => setMaximum(Number(event.target.value))} disabled={busy} /></label>
        {semantic && !save && <fieldset>
          <legend>Optional private local context</legend>
          <label><input type="checkbox" checked={documents} onChange={(event) => setDocuments(event.target.checked)} disabled={busy} /> Retrieve visible documents</label>
          <label><input type="checkbox" checked={memories} onChange={(event) => setMemories(event.target.checked)} disabled={busy} /> Use visible saved memories</label>
          <p>Context-assisted requests are not saved or sent to a hosted model.</p>
        </fieldset>}
        <button className="button-primary" disabled={busy || !prompt.trim()}>{busy ? 'Working…' : save ? 'Queue local run' : 'Run local model'}</button>
      </form>
      {streaming && <section aria-label="Live local response"><p role="status">Receiving local model output…</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{draftOutput}</pre><button type="button" onClick={()=>controller.current?.abort()}>Cancel streaming</button></section>}
      {direct && <>
        <Result result={direct.result} />
        {(direct.documents.length > 0 || direct.memory_ids.length > 0) && <section>
          <h3>Context references</h3>
          {direct.documents.map((ref) => <p key={ref.document_id + ref.ordinal}>Document {ref.document_id} · revision {ref.revision} · excerpt {ref.ordinal}</p>)}
          {direct.memory_ids.map((id) => <p key={id}>Memory {id}</p>)}
        </section>}
      </>}
      {durable && <>
        <h3>Saved runs</h3>
        <button type="button" className="button-secondary" disabled={busy} onClick={() => setReload((value) => value + 1)}>Refresh history</button>
        {runs.filter((row) => row.mode === mode).map((row) => <article className="feedback" key={row.id}>
          <p role="status">{row.state.replaceAll('_', ' ')}</p>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.prompt}</pre>
          {row.result && <Result result={row.result} />}
          {row.error_code && <p role="alert">{row.error_code}</p>}
          {row.parent_id && <p>Previous turn: {row.parent_id}</p>}
          {active(row) ? <button type="button" disabled={busy} onClick={() => {
            if (window.confirm('Cancel this local run?')) void send({ operation: 'cancel', workspace_id: workspaceId, id: row.id });
          }}>Cancel</button> : <>
            {mode === 'chat' && row.state === 'succeeded' && <button type="button" disabled={busy} onClick={() => {
              setSave(true); setDocuments(false); setMemories(false); setParent(row.id);
            }}>Continue conversation</button>}
            <button type="button" disabled={busy} onClick={() => {
              if (window.confirm('Remove this saved local run?')) void send({ operation: 'forget', workspace_id: workspaceId, id: row.id });
            }}>Forget run</button>
          </>}
        </article>)}
      </>}
    </section>
  );
}

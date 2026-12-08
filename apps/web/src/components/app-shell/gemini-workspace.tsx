'use client';

import { useEffect, useRef, useState } from 'react';
import { watchRun } from '@/lib/run-events';
import {
  geminiHistory, geminiRun, geminiCancel, geminiForget,
  type GeminiCommand, type GeminiRun,
} from '@/lib/gemini-chat';

async function command(input: GeminiCommand, signal?: AbortSignal) {
  const response = await fetch('/api/ai/gemini-chat', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error('Request not confirmed.');
  return (await response.json()).data as unknown;
}

const waiting = (row: GeminiRun) =>
  row.state === 'queued' || row.state === 'running' || row.answer_state === 'accounting_pending';

function Answer({ row }: { row: GeminiRun }) {
  return (
    <article className="feedback">
      <h3>{row.model_id}</h3>
      <p role="status">{row.state.replaceAll('_', ' ')} · {row.answer_state.replaceAll('_', ' ')}</p>
      <h4>Prompt</h4>
      <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.prompt}</pre>
      {row.answer_state === 'available' && (
        <>
          <h4>Verified answer</h4>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{row.answer}</pre>
          <p>{row.usage?.output_tokens} output tokens · Independently verified zero cost</p>
        </>
      )}
      {row.answer_state === 'accounting_pending' && <p>Answer held until independent cost evidence is recorded.</p>}
      {row.error_code && <p role="alert">{row.error_code}</p>}
    </article>
  );
}

export default function GeminiWorkspace({ workspaceId, compare }: {
  workspaceId: string;
  compare: boolean;
}) {
  const [runs, setRuns] = useState<GeminiRun[]>([]);
  const [prompt, setPrompt] = useState('');
  const [source, setSource] = useState<string | null>(null);
  const [maximum, setMaximum] = useState(256);
  const [consent, setConsent] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<GeminiRun[]>([]);
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const mutation = useRef(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (busy) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const deadline = Date.now() + 5 * 60 * 1000;
    async function read() {
      try {
        const next = geminiHistory.parse(await command(
          { operation: 'list', workspace_id: workspaceId }, abort.signal,
        ));
        if (abort.signal.aborted) return;
        setRuns(next);
        const released = new Set(next.filter((row) => row.answer_state === 'available').map((row) => row.id));
        setSource((previous) => previous && released.has(previous) ? previous : null);
        setSelected((previous) => previous.filter((id) => released.has(id)));
        setComparison((previous) => previous.length && previous.every((row) => released.has(row.id)) ? previous : []);
        const pending = next.find(waiting);
        if (pending && Date.now() < deadline) {
          await watchRun('/api/ai/gemini-chat', workspaceId, pending,
            (raw) => geminiRun.parse(raw), (row) => {
              if (!abort.signal.aborted)
                setRuns((previous) => previous.map((entry) => entry.id === row.id ? row : entry));
            }, abort.signal);
          if (!abort.signal.aborted && Date.now() < deadline)
            timer = setTimeout(read, 1000);
        }
      } catch {
        if (!abort.signal.aborted) {
          setRuns([]);
          setComparison([]);
          setNotice('History unavailable. Refresh before another submission.');
        }
      }
    }
    void read();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [workspaceId, reload, busy]);

  async function send(input: GeminiCommand) {
    if (mutation.current) return;
    mutation.current = true;
    setBusy(true);
    setNotice('');
    const abort = new AbortController();
    controller.current = abort;
    try {
      const raw = await command(input, abort.signal);
      if (abort.signal.aborted) return;
      if (input.operation === 'compare') {
        setComparison(geminiHistory.parse(raw));
      } else if (input.operation === 'cancel') {
        geminiCancel.parse(raw);
      } else if (input.operation === 'forget') {
        if (!geminiForget.parse(raw).removed) throw new Error('Not removed');
        setRuns((previous) => previous.filter((row) => row.id !== input.id));
        setComparison([]);
      } else {
        const row = geminiRun.parse(raw);
        setRuns((previous) => [row, ...previous.filter((entry) => entry.id !== row.id)].slice(0, 10));
        if (input.operation === 'submit' || input.operation === 'continue') { setPrompt(''); setConsent(false); setSource(null); }
      }
    } catch {
      if (!abort.signal.aborted)
        setNotice('Operation not confirmed. Refresh history before another request. No automatic retry.');
    } finally {
      if (controller.current === abort) controller.current = null;
      mutation.current = false;
      if (!abort.signal.aborted) setBusy(false);
    }
  }

  return (
    <section aria-label={compare ? 'Compare saved Gemini answers' : 'Gemini chat'}>
      <h2>{compare ? 'Compare saved Gemini answers' : 'Gemini chat'}</h2>
      <p>{compare
        ? 'Compare independently released saved answers without making another provider request.'
        : 'Only your authorized Gemini connection is used. Answers stay withheld until independent zero-cost evidence is recorded.'}</p>
      {notice && <p role="alert">{notice}</p>}
      <button type="button" className="button-secondary" disabled={busy} onClick={() => setReload((value) => value + 1)}>Refresh history</button>
      {!compare && (
        <form onSubmit={(event) => {
          event.preventDefault();
          if (!consent || !prompt.trim() || new TextEncoder().encode(prompt).length > (source ? 2000 : 4000)) return;
          if (source) void send({ operation: 'continue', workspace_id: workspaceId, id: crypto.randomUUID(), source_id: source, prompt, max_output: maximum, consent: true });
          else void send({ operation: 'submit', workspace_id: workspaceId, id: crypto.randomUUID(), prompt, max_output: maximum, consent: true });
        }}>
          {source && <p>Continuing a released turn. Prior prompt and answer excerpts will be included in the new saved request and sent to Gemini. <button type="button" onClick={() => { setSource(null); setConsent(false); }} disabled={busy}>Start new chat</button></p>}
          <label>Message<textarea required maxLength={source ? 2000 : 4000} value={prompt} onChange={(event) => setPrompt(event.target.value)} /></label>
          <label>Maximum output tokens<input type="number" required min={1} max={512} value={maximum} onChange={(event) => setMaximum(Number(event.target.value))} /></label>
          <label><input type="checkbox" required checked={consent} onChange={(event) => setConsent(event.target.checked)} /> Send this message to Google Gemini using my authorized connection.</label>
          <button className="button-primary" disabled={busy || !consent || !prompt.trim()}>Send message</button>
        </form>
      )}
      <h3>{compare ? 'Choose two or three released answers' : 'Recent runs'}</h3>
      {!runs.length && <p>No accessible saved runs.</p>}
      {runs.filter((row) => !compare || row.answer_state === 'available').map((row) => (
        <div key={row.id}>
          {compare ? (
            <label>
              <input type="checkbox" checked={selected.includes(row.id)}
                disabled={busy || (!selected.includes(row.id) && selected.length >= 3)}
                onChange={(event) => setSelected((previous) => event.target.checked ? [...previous, row.id] : previous.filter((id) => id !== row.id))} />
              {row.prompt.slice(0, 160)} · {row.model_id}
            </label>
          ) : (
            <>
              <Answer row={row} />
              {row.answer_state === 'available' && <button type="button" disabled={busy} onClick={() => { setSource(row.id); setConsent(false); }}>Continue from this answer</button>}
              {(row.state === 'queued' || row.state === 'running') && (
                <button type="button" disabled={busy} onClick={() => {
                  if (window.confirm('Cancel this run?')) void send({ operation: 'cancel', workspace_id: workspaceId, id: row.id });
                }}>Cancel</button>
              )}
              {['succeeded','failed','cancelled'].includes(row.state) && row.answer_state !== 'accounting_pending' && (
                <button type="button" disabled={busy} onClick={() => {
                  if (window.confirm('Submit the same prompt as a new authorized Gemini request? The original run is retained.'))
                    void send({ operation: 'regenerate', workspace_id: workspaceId, source_id: row.id, id: crypto.randomUUID(), consent: true });
                }}>Regenerate</button>
              )}
              {row.state !== 'queued' && row.state !== 'running' && (
                <button type="button" disabled={busy} onClick={() => {
                  if (window.confirm('Remove this saved prompt and answer? Accounting evidence is retained.'))
                    void send({ operation: 'forget', workspace_id: workspaceId, id: row.id });
                }}>Forget run</button>
              )}
            </>
          )}
        </div>
      ))}
      {compare && <>
        <button className="button-primary" disabled={busy || selected.length < 2} onClick={() => void send({ operation: 'compare', workspace_id: workspaceId, ids: selected })}>Compare saved answers</button>
        <div className="feedback" aria-label="Comparison results">{comparison.map((row) => <Answer key={row.id} row={row} />)}</div>
      </>}
    </section>
  );
}

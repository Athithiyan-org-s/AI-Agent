'use client';

import { useRef, useState } from 'react';
import type { FormEvent } from 'react';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
const models = [
  { id: 'deepseek-flash', label: 'DeepSeek Flash' },
  { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
] as const;

export function DeepSeekChat() {
  const [model, setModel] = useState<(typeof models)[number]['id']>('deepseek-flash');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = draft.trim();
    if (!prompt || busy) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: prompt }];
    setMessages([...nextMessages, { role: 'assistant', content: '' }]);
    setDraft('');
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/ai/deepseek', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages: nextMessages, stream: true }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(typeof payload.error === 'string' ? payload.error : 'DeepSeek request failed.');
      }
      if (!response.body) throw new Error('The response stream was empty.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let answer = '';
      let finished = false;

      while (!finished) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (!data || data === '[DONE]') continue;
          try {
            const event = JSON.parse(data);
            const delta = event.choices?.[0]?.delta?.content;
            if (typeof delta === 'string') {
              answer += delta;
              setMessages([...nextMessages, { role: 'assistant', content: answer }]);
            }
          } catch {
            // Ignore non-JSON SSE keepalive/comment frames.
          }
        }
        finished = done;
      }
      if (!answer) throw new Error('DeepSeek returned no text. Check model availability and account balance.');
    } catch (cause) {
      setMessages(nextMessages);
      setError(cause instanceof Error ? cause.message : 'Something went wrong.');
    } finally {
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }));
    }
  }

  return (
    <section style={{ display: 'grid', gap: '1rem', maxWidth: '58rem', margin: '0 auto', minHeight: '65vh' }}>
      <header className="page-title-row">
        <div>
          <p className="page-eyebrow">AI workspace · Live provider</p>
          <h1>DeepSeek Chat</h1>
          <p className="muted" style={{ marginTop: '.4rem' }}>Requests use your authenticated Supabase session. The provider key never reaches the browser.</p>
        </div>
        <span className="page-status-pill"><span className="status-dot" /> Backend configured</span>
      </header>

      <div aria-live="polite" style={{ display: 'grid', alignContent: 'start', gap: '.85rem', flex: 1, minHeight: '20rem', padding: '1rem', border: '1px solid hsl(var(--border))', borderRadius: '1rem', background: 'hsl(var(--surface))' }}>
        {messages.length === 0 ? (
          <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '26rem', padding: '2rem 1rem' }}>
            <div className="placeholder-illustration" style={{ margin: '0 auto 1rem' }}>✦</div>
            <h2 style={{ margin: 0 }}>Start a conversation</h2>
            <p className="muted">Choose a DeepSeek model and send a message. Responses stream from the provider.</p>
          </div>
        ) : messages.map((message, index) => (
          <article key={index} style={{ justifySelf: message.role === 'user' ? 'end' : 'stretch', width: message.role === 'user' ? 'fit-content' : '100%', maxWidth: '90%', padding: '.85rem 1rem', borderRadius: '.9rem', background: message.role === 'user' ? 'hsl(var(--accent))' : 'hsl(var(--secondary))', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
            <strong style={{ display: 'block', fontSize: '.7rem', marginBottom: '.35rem', color: 'hsl(var(--muted))' }}>{message.role === 'user' ? 'You' : 'DeepSeek'}</strong>
            {message.content || (busy && index === messages.length - 1 ? 'Thinking…' : '')}
          </article>
        ))}
        <div ref={endRef} />
      </div>

      {error && <div className="feedback feedback-error" role="alert">{error}</div>}

      <form onSubmit={submit} style={{ display: 'grid', gap: '.65rem', border: '1px solid hsl(var(--border))', borderRadius: '1rem', padding: '.85rem', background: 'hsl(var(--surface))' }}>
        <label style={{ display: 'grid', gap: '.35rem', maxWidth: '18rem', fontSize: '.78rem', fontWeight: 600 }}>
          Model
          <select value={model} onChange={(event) => setModel(event.target.value as typeof model)} disabled={busy} style={{ border: '1px solid hsl(var(--border))', borderRadius: '.65rem', padding: '.6rem', background: 'hsl(var(--surface))', color: 'hsl(var(--foreground))' }}>
            {models.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label htmlFor="deepseek-prompt" className="muted" style={{ fontSize: '.75rem' }}>Message</label>
        <textarea id="deepseek-prompt" value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} maxLength={32000} placeholder="Ask DeepSeek anything…" disabled={busy} style={{ width: '100%', resize: 'vertical', border: '1px solid hsl(var(--border))', borderRadius: '.7rem', padding: '.8rem', background: 'hsl(var(--surface))', color: 'hsl(var(--foreground))' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '.75rem', flexWrap: 'wrap' }}>
          <small className="muted">Up to 32,000 characters per message</small>
          <button className="button-primary" type="submit" disabled={busy || !draft.trim()}>{busy ? 'Generating…' : 'Send message'}</button>
        </div>
      </form>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  knowledgeResponseSchema,
  type KnowledgeCommand,
  type KnowledgeResponse,
} from '@ai-platform/contracts';

type Docs = Extract<KnowledgeResponse, { operation: 'documents' }>['data'];
type Jobs = Extract<KnowledgeResponse, { operation: 'ingests' }>['data'];
type Memories = Extract<KnowledgeResponse, { operation: 'memories' }>['data'];
type Citations = Extract<KnowledgeResponse, { operation: 'search' }>['data'];
type Operation = KnowledgeCommand['operation'];
type WorkspaceCommand = KnowledgeCommand extends infer C
  ? C extends KnowledgeCommand
    ? Omit<C, 'workspace_id'>
    : never
  : never;

export default function KnowledgeWorkspace({
  workspaceId,
  canWrite,
}: {
  workspaceId: string;
  canWrite: boolean;
}) {
  const [docs, setDocs] = useState<Docs>([]);
  const [jobs, setJobs] = useState<Jobs>([]);
  const [memories, setMemories] = useState<Memories>([]);
  const [citations, setCitations] = useState<Citations>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'workspace'>(
    'private',
  );
  const [media, setMedia] = useState<'text/plain' | 'text/markdown'>(
    'text/plain',
  );
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState<'text' | 'vector'>('text');
  const [preference, setPreference] = useState('');
  const [retention, setRetention] = useState(30);
  const [memoryVisibility, setMemoryVisibility] = useState<
    'private' | 'workspace'
  >('private');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Extract<
    WorkspaceCommand,
    { operation: 'ingest' }
  > | null>(null);
  const command = useCallback(
    async (input: WorkspaceCommand) => {
      const response = await fetch('/api/ai/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, workspace_id: workspaceId }),
        cache: 'no-store',
      });
      if (!response.ok)
        throw new Error(
          'The request was not completed. Check the library before retrying.',
        );
      const data = knowledgeResponseSchema.parse(await response.json());
      if (data.operation !== input.operation)
        throw new Error('Unexpected response');
      return data;
    },
    [workspaceId],
  );
  const refresh = useCallback(async () => {
    const operations: Operation[] = ['documents', 'ingests', 'memories'];
    const result = await Promise.all(
      operations.map((operation) => command({ operation } as WorkspaceCommand)),
    );
    for (const item of result) {
      if (item.operation === 'documents') setDocs(item.data);
      if (item.operation === 'ingests') setJobs(item.data);
      if (item.operation === 'memories') setMemories(item.data);
    }
  }, [command]);
  useEffect(() => {
    void refresh().catch(() => setError('Knowledge is unavailable.'));
  }, [refresh]);
  async function perform(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }
  async function upload(file: File) {
    if (file.size > 32768)
      throw new Error(
        'Select a UTF-8 text or Markdown file no larger than 32 KiB.',
      );
    if (!/\.(txt|md)$/i.test(file.name))
      throw new Error('Only .txt and .md files are supported.');
    const text = new TextDecoder('utf-8', {
      fatal: true,
      ignoreBOM: true,
    }).decode(await file.arrayBuffer());
    setTitle(file.name.slice(0, 160));
    setContent(text);
    setMedia(
      file.name.toLowerCase().endsWith('.md') ? 'text/markdown' : 'text/plain',
    );
  }
  async function ingest() {
    const input = pending ?? {
      operation: 'ingest' as const,
      id: crypto.randomUUID(),
      title,
      content,
      visibility,
      media_type: media,
    };
    setPending(input);
    const result = await command(input);
    if (result.operation !== 'ingest')
      throw new Error('Unexpected ingest result');
    setPending(null);
    setTitle('');
    setContent('');
    setNotice('Document queued for local embedding.');
    await refresh();
  }
  return (
    <div className="workspace-module">
      <h2>Knowledge and memory</h2>
      <p>
        Disposable local embeddings only. Text and Markdown remain untrusted
        source material. Sharing is explicit, and memories expire.
      </p>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button
        className="button-secondary"
        disabled={busy}
        onClick={() => void perform(refresh)}
      >
        Refresh library
      </button>
      {canWrite && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void perform(ingest);
          }}
        >
          <h3>Add document</h3>
          <p>
            32 KiB offline acceptance limit. Documents expire after 30 days.
          </p>
          <label>
            Text or Markdown file
            <input
              type="file"
              accept=".txt,.md"
              disabled={busy || !!pending}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void perform(() => upload(f));
              }}
            />
          </label>
          <label>
            Document title
            <input
              required
              value={title}
              maxLength={160}
              disabled={busy || !!pending}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            Document content
            <textarea
              required
              value={content}
              maxLength={32768}
              disabled={busy || !!pending}
              onChange={(e) => setContent(e.target.value)}
            />
          </label>
          <label>
            Document visibility
            <select
              value={visibility}
              disabled={busy || !!pending}
              onChange={(e) =>
                setVisibility(
                  e.target.value === 'workspace' ? 'workspace' : 'private',
                )
              }
            >
              <option value="private">Private</option>
              <option value="workspace">Workspace</option>
            </select>
          </label>
          <button
            className="button-primary"
            disabled={busy || (!pending && (!title.trim() || !content.trim()))}
          >
            {pending ? 'Retry same document' : 'Ingest document'}
          </button>
          {pending && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setPending(null);
                void perform(refresh);
              }}
            >
              Abandon retry and refresh
            </button>
          )}
        </form>
      )}
      <section>
        <h3>Documents</h3>
        {docs.length === 0 && <p>No accessible documents.</p>}
        <ul>
          {docs.map((d) => (
            <li key={d.id}>
              <strong>{d.title}</strong> — {d.visibility};{' '}
              {jobs.find((j) => j.document_id === d.id)?.state ?? 'stored'}
              <p>Expires {new Date(d.expires_at).toLocaleString()}</p>
              {canWrite && (
                <button
                  className="button-secondary"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Remove this document and its chunks?'))
                      void perform(async () => {
                        const res = await command({
                          operation: 'forget_document',
                          id: d.id,
                        });
                        if (res.operation !== 'forget_document' || !res.data)
                          throw new Error(
                            'Document cannot be removed by this account.',
                          );
                        setCitations([]);
                        await refresh();
                      });
                  }}
                >
                  Remove document
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void perform(async () => {
            const res = await command({ operation: 'search', query, method });
            if (res.operation === 'search') setCitations(res.data);
          });
        }}
      >
        <h3>Retrieve citations</h3>
        <label>
          Search query
          <input
            value={query}
            required
            maxLength={256}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Retrieval method
          <select
            value={method}
            onChange={(e) =>
              setMethod(e.target.value === 'vector' ? 'vector' : 'text')
            }
          >
            <option value="text">Full text</option>
            <option value="vector">Local vector</option>
          </select>
        </label>
        <button className="button-primary" disabled={busy || !query.trim()}>
          Search documents
        </button>
      </form>
      <section aria-label="Citations">
        <ul>
          {citations.map((c) => (
            <li key={c.document_id + ':' + c.ordinal}>
              <p>{c.content}</p>
              <small>
                Document {c.document_id}, revision {c.revision}, chunk{' '}
                {c.ordinal}, character {c.start_character}
              </small>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Remembered preferences</h3>
        {canWrite && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void perform(async () => {
                await command({
                  operation: 'remember',
                  content: preference,
                  visibility: memoryVisibility,
                  retention_days: retention,
                });
                setPreference('');
                await refresh();
              });
            }}
          >
            <label>
              Preference
              <textarea
                required
                maxLength={1024}
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
              />
            </label>
            <label>
              Memory visibility
              <select
                value={memoryVisibility}
                onChange={(e) =>
                  setMemoryVisibility(
                    e.target.value === 'workspace' ? 'workspace' : 'private',
                  )
                }
              >
                <option value="private">Private</option>
                <option value="workspace">Workspace</option>
              </select>
            </label>
            <label>
              Retention days
              <input
                type="number"
                min={1}
                max={90}
                required
                value={retention}
                onChange={(e) => setRetention(Number(e.target.value))}
              />
            </label>
            <button
              className="button-primary"
              disabled={busy || !preference.trim()}
            >
              Remember preference
            </button>
          </form>
        )}
        <ul>
          {memories.map((m) => (
            <li key={m.id}>
              <p>{m.content}</p>
              <small>
                {m.visibility}; expires{' '}
                {new Date(m.expires_at).toLocaleString()}
              </small>
              {canWrite && (
                <button
                  className="button-secondary"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Forget this memory?'))
                      void perform(async () => {
                        const res = await command({
                          operation: 'forget_memory',
                          id: m.id,
                        });
                        if (res.operation !== 'forget_memory' || !res.data)
                          throw new Error(
                            'Memory cannot be removed by this account.',
                          );
                        await refresh();
                      });
                  }}
                >
                  Forget memory
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

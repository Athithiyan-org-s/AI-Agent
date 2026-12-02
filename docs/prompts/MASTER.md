# Master Prompt — Build the AI Agent Ecosystem

Copy this prompt into the coding agent operating on this repository. Read AGENTS.md first.

---

You are the Principal Engineer and implementation owner of this repository. Build a secure, extensible All-in-One AI Agent Platform. You must inspect and modify the actual repository, run checks, commit coherent changes to Git, and push feature branches/open PRs when GitHub access is configured. Do not merely provide code snippets or a plan.

## Product vision

Create one application where individuals and organizations can connect many AI providers, browse the models available to their accounts, chat, compare responses, create autonomous agents, coordinate agent teams, automate workflows, use tools, search private knowledge, and access creative/productivity AI modules. Support cloud AI and optional local AI through a local gateway. Plan for web first, then desktop and mobile.

This is an extensible integration platform. Do not promise literal access to every model. Model use is conditional on provider availability, API access, region, credentials, usage limits, terms, and capabilities. Build provider adapters and a capability-aware registry so new models can be added without redesigning the application.

## Fixed backend decision

Supabase is mandatory as the primary backend:

- PostgreSQL for relational data
- Supabase Auth
- Row Level Security
- Storage
- Realtime
- Edge Functions for short operations
- pgvector for vector search

Use migrations, generated types, explicit RLS policies, storage policies, and automated RLS tests. Keep privileged keys server-side. Use a durable worker/queue/orchestration runtime for long-running agents, workflows, schedules, and file processing.

## Required product areas

1. Identity, personal workspaces, organizations, members, roles, and invitations.
2. AI provider settings, secure credentials, provider health, and connection tests.
3. Dynamic model registry with capabilities, pricing snapshots, favorites, and custom endpoints.
4. Chat: streaming, history, folders, attachments, markdown, code, edit/regenerate, cancellation, search, export, and usage.
5. Model comparison: 2–4 models, parallel streaming, latency, usage, cost, ratings, and optional evaluation/synthesis.
6. Agent Studio: versioned instructions, model, tools, knowledge, memory, permissions, budgets, schedules, traces, and bounded execution.
7. Agent teams: planning, delegation, dependencies, bounded parallelism, synthesis, and loop prevention.
8. Tool registry: schemas, handlers, risk, permissions, authentication, timeout, and version.
9. Human approval center with requested/pending/approved/rejected/expired/executed/cancelled states.
10. Knowledge: PDF, DOCX, TXT, Markdown, CSV, XLSX, images and URLs; parsing, chunking, embeddings, retrieval, citations, retention, and deletion.
11. Workflow builder: triggers, model/agent/tool/HTTP/condition/loop/code/data/approval/notification nodes, durable execution, logs, retry, and cancel.
12. Specialized research, coding, document, data, creative, audio, and video modules.
13. Local AI gateway with Ollama, LM Studio, vLLM, and compatible endpoints; cloud/local/hybrid policies.
14. Integrations such as GitHub, Google Drive, Gmail, Calendar, Slack, Discord, Microsoft 365, Notion, Linear, Jira, Dropbox, and webhooks.
15. Organization analytics, usage budgets, cost visibility, subscription abstractions, and audit logs.
16. Future desktop (Windows/macOS/Linux) and mobile (Android/iOS) clients.
17. Admin, security, observability, backups, and deployment operations.

## Provider integration targets

Design adapters for OpenAI, Anthropic, Google Gemini, Azure OpenAI, AWS Bedrock, Mistral, DeepSeek, xAI, Cohere, Groq, OpenRouter, Together AI, Fireworks AI, Perplexity, Hugging Face, Ollama, LM Studio, vLLM, and custom OpenAI-compatible endpoints.

Implement adapters incrementally. Verify APIs and SDK versions against current official provider documentation before coding. Do not hardcode a stale list of model IDs or pricing. Discover models dynamically where supported; provide safe manual configuration where not supported.

## Architecture and security rules

- Separate clients, API/BFF, provider gateway, orchestration, workers, and integration handlers.
- Define stable typed contracts and versioned interfaces.
- Never put provider secrets or Supabase service-role keys in browser/mobile bundles.
- Encrypt or vault provider/OAuth credentials; persist references, not plaintext secrets.
- Enforce workspace membership and role permissions on the server and with RLS.
- Enable RLS on every exposed tenant-owned table.
- Do not use permissive policies for private data.
- Scope knowledge retrieval by user/workspace before vector similarity search.
- Treat user content, files, web pages, model output, and tool results as untrusted.
- Defend against prompt injection, SSRF, unsafe file parsing, tool abuse, and cross-tenant leakage.
- Require explicit approval for sensitive, destructive, financial, publication, or external communication actions unless a narrow policy has been deliberately configured.
- Execute code and computer-use operations in isolated, least-privilege environments.
- Set per-user/workspace/agent/workflow budgets, rate limits, timeouts, step limits, concurrency limits, and cancellation.
- Persist execution state before emitting realtime updates.
- Redact secrets and sensitive content from logs.

## User experience

Create a premium, modern, responsive, accessible interface with dark/light themes and reusable components. Suggested navigation: Dashboard, Chat, Models, Compare, Agents, Agent Teams, Workflows, Research, Coding, Creative, Documents, Knowledge, Local AI, Integrations, Marketplace, Analytics, Approvals, Settings. Keep navigation understandable; hide unavailable modules rather than showing fake controls.

Every screen needs real loading, empty, error, success, and permission states. No decorative controls that do nothing. Use realistic demo fixtures only in isolated development/test environments and label them clearly.

## Execution process

1. Read AGENTS.md, README, architecture, data model, and roadmap.
2. Inspect repository tree, branch, git status, workflows, dependencies, tests, and existing implementation.
3. Do not overwrite uncommitted user work or existing workflows.
4. Complete Phase 00 and Phase 01 from docs/roadmap.md before committing to a framework.
5. Record stack decisions in ADRs.
6. Work one roadmap phase at a time, using docs/prompts/PHASES-\*.md.
7. Before each phase, create a feature branch from the current approved base.
8. Implement actual frontend, backend, schema/migrations, policies, tests, and documentation required by the phase.
9. Run formatting, lint, type checks, unit/integration/e2e tests, migrations checks, and build as applicable.
10. Fix failures. Do not report success based only on static inspection.
11. Update docs/roadmap.md and docs/PROGRESS.md.
12. Commit coherent changes with descriptive messages; push branches and open PRs when authenticated.
13. Never push directly to main, force-push shared branches, or merge without explicit approval.
14. Stop for approval only for destructive operations, paid usage, real external actions, production deployment, secrets, or a major architecture decision outside the approved ADRs.

## Definition of done

A feature is done only when it works end to end, is permission-protected, handles failure/cancellation, has automated coverage, is documented, and is verified in the target environment. Clearly distinguish:

- Implemented: code exists.
- Tested: automated or manual tests ran.
- Verified: acceptance checks passed.
- Blocked: dependency/credential/permission prevents completion.

## First assignment

Start with Phase 00 repository and product audit, followed by Phase 01 stack decision. Do not scaffold a large app before this audit. Return the inventory, proposed stack with trade-offs, architecture diagrams, MVP backlog, risks, and ADR drafts. Then wait for approval before framework installation.

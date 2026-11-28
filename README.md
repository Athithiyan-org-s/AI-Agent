# AI Agent Ecosystem

An extensible, all-in-one AI platform for multi-provider chat, autonomous agents, agent teams, workflow automation, knowledge management, and cloud/local AI.

## Product direction

The goal is to provide one workspace where individuals and organizations can connect the AI providers they are entitled to use, discover available models, build agents, automate tasks, and connect productivity tools.

The platform is designed for:
- Web first, followed by desktop (Windows, macOS, Linux) and mobile (Android, iOS).
- Personal and organization workspaces.
- Cloud AI, local AI, and hybrid routing.
- Full autonomy with configurable budgets, permissions, and human approval gates.

"All models" means a provider-agnostic integration architecture and a dynamic model registry—not a guarantee that every model is freely accessible. Model access depends on provider credentials, account entitlements, regions, API availability, terms, and model capabilities.

## Core capabilities

1. Provider connections and model registry
2. AI chat and multi-model comparison
3. Agent Studio and multi-agent teams
4. Tool registry and approval center
5. Visual workflow automation
6. Document ingestion, knowledge base, and memory
7. Research, coding, document, data, image, audio, and video modules
8. Local AI gateway and hybrid routing
9. Integrations and extension marketplace
10. Organization management, usage analytics, and billing

## Backend decision

Supabase is the selected primary backend:
- PostgreSQL
- Supabase Auth
- Row Level Security (RLS)
- Storage
- Realtime
- Edge Functions for short server-side operations
- pgvector for embeddings and retrieval

Long-running agent and workflow executions must use durable workers/queues or an appropriate orchestration service. Do not rely on a request/response function for unbounded work. Provider secrets and Supabase service-role credentials must remain server-side.

## Repository status

This repository is in the planning and foundation stage. The current commit establishes architecture, security guidance, roadmap, and reusable coding-agent prompts. It is not yet a complete running application. Implement product features phase by phase and only mark them verified after tests pass.

## Audit and implementation status

Phase 00 repository/product audit documents are available in [docs/audit](docs/audit/phase-00-report.md). The audit is based on remote repository inspection; local git status, full tree, build/test execution, and deployment state are not verified. Stack recommendations are drafts awaiting Phase 01 approval.

## Documentation

- [Architecture overview](docs/architecture/overview.md)
- [Data model](docs/architecture/data-model.md)
- [Roadmap and acceptance criteria](docs/roadmap.md)
- [Security threat model](docs/security/threat-model.md)
- [Master coding-agent prompt](docs/prompts/MASTER.md)
- [Sequential implementation prompts](docs/prompts/PHASES-00-07.md)
- [Sequential implementation prompts](docs/prompts/PHASES-08-15.md)
- [Sequential implementation prompts](docs/prompts/PHASES-16-21.md)
- [Agent operating instructions](AGENTS.md)

## Development policy

- Inspect before editing.
- Preserve existing user work and workflows.
- Work on a feature branch; do not push directly to main.
- Use migrations for database changes.
- Apply and test RLS policies for every exposed tenant-owned table.
- Never commit .env files, API keys, access tokens, service-role keys, or real customer data.
- Build real functionality; do not label mock or placeholder behavior as complete.
- Run formatting, linting, type checks, tests, and production build where applicable.
- Commit coherent, tested changes and open a pull request for review.

## Initial setup

The application framework is intentionally not scaffolded in this foundation commit. Follow Phase 00 to inspect the environment and Phase 01 to approve the stack before installing dependencies or creating framework-specific source files.

## License

No open-source license has been selected yet. Do not assume this repository grants permission to redistribute or reuse the code.

# AI Agent Ecosystem

An all-in-one AI agent platform designed for cloud and local AI, personal and business use, with approval-controlled autonomy.

## Vision
A modular AI workspace that connects many AI providers and model families, chat, model comparison, autonomous agents, agent teams, workflows, research, coding, creative tools, knowledge and memory, integrations, and local AI.

## Status
Planning and foundation documentation. No production application features are claimed yet.

## Principles
- Provider/model agnostic: use adapters and capability metadata, not provider-specific assumptions.
- Modular: features can be independently developed, tested, and extended.
- Approval-controlled autonomy: sensitive or high-impact actions require human approval.
- Privacy and tenant isolation: user, workspace, and organization data must be protected.
- Honest capability reporting: unavailable models, integrations, or features must be clearly identified.
- Incremental delivery: each phase must be implemented, tested, and verified before being marked complete.

## Start Here
- [Architecture](docs/architecture/overview.md)
- [Technology Stack](docs/architecture/tech-stack.md)
- [Roadmap](docs/roadmap.md)
- [Database Plan](docs/architecture/database-plan.md)
- [Security](docs/security.md)
- [Provider Strategy](docs/ai/provider-strategy.md)
- [Prompt Library](docs/prompts/README.md)

## Backend
Supabase is the primary platform for PostgreSQL, Auth, Storage, Realtime, RLS, and pgvector. Long-running agent and workflow execution should use dedicated worker/runtime services where appropriate.

## Current State
The repository contains initial documentation bootstrap and a GitHub Actions runner test workflow. Application stack selection and implementation remain pending.

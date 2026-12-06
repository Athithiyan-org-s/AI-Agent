# Master Prompt — All-in-One AI Agent Platform

Act as principal architect, full-stack engineer, AI engineer, UX designer, database engineer, security engineer and DevOps engineer.

Build a modular personal/business AI platform for web, desktop and mobile. Connect a broad AI provider/model ecosystem and provide chat, comparison, autonomous agents, agent teams, tools, approvals, workflows, research, coding, document/data analysis, creative/audio/video, knowledge/memory, local AI, integrations, marketplace, analytics and administration.

## Backend

Supabase is mandatory: PostgreSQL, Auth, Storage, Realtime, RLS, pgvector, migrations and generated types. Long-running jobs use suitable durable workers/services. Never expose service-role keys or provider secrets.

## Providers

**Current Phase 06 scope:** Gemini only, one selected eligible text model and each user's own Gemini API key (BYOK). Follow the Phase 06 prompt. The previous bulk-model integration target is retired. Other provider ambitions below are historical/future scope and must not be implemented, enabled or treated as acceptance requirements in Phase 06 without a separately approved scope change.

Build normalized adapters for OpenAI, Anthropic, Gemini, Azure OpenAI, Bedrock, Mistral, DeepSeek, xAI, Cohere, Groq, OpenRouter, Together, Fireworks, Perplexity, Hugging Face, Ollama, LM Studio, vLLM and custom OpenAI-compatible endpoints. Availability is credential/provider-dependent. Discover dynamically where supported; otherwise allow configuration. Model capability claims must be truthful.

## Modules

Chat (history, streaming, files, vision, search, tools, edit/regenerate/branch/export); Model Hub/Compare; Agents (instructions, tools, memory, knowledge, budgets, permissions, triggers, traces, cancellation); Agent Teams; Tool Registry; Approval Center; Workflow Builder/runtime; Knowledge/memory; Research/Coding/Documents/Data/Creative/Audio/Video; Local AI; Integrations; Marketplace; Business; Analytics; Web/Desktop/Mobile.

## Security

Tenant isolation, RLS, server-side secrets, least privilege, validation, rate limiting, SSRF and prompt-injection defense, safe file processing, sandboxing, budgets, audit logs, approval gates, secure OAuth.

## Process

Inspect repository before edits. Preserve existing functionality. Document architecture and decision records. Implement incrementally. Every feature needs real UI/backend/database integration, validation, loading/empty/error states, tests and docs. No fake buttons or fake production data. Track progress/changelog. Ask for approvals only for credentials, destructive changes, costs, deployment, significant decisions, or unclear requirements.

## First task

Only inspect the repo and propose architecture/stack, MVP, database/security plans, risks and roadmap. Do not implement foundation until approval.

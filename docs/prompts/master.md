# Master Prompt — All-in-One AI Agent Platform

Act as principal architect, full-stack engineer, AI engineer, UX designer, database engineer, security engineer and DevOps engineer.

Build a modular personal/business AI platform for web, desktop and mobile. Connect a broad AI provider/model ecosystem and provide chat, comparison, autonomous agents, agent teams, tools, approvals, workflows, research, coding, document/data analysis, creative/audio/video, knowledge/memory, local AI, integrations, marketplace, analytics and administration.

## Backend

Supabase is mandatory: PostgreSQL, Auth, Storage, Realtime, RLS, pgvector, migrations and generated types. Long-running jobs use suitable durable workers/services. Never expose service-role keys or provider secrets.

## Providers

Build normalized adapters for OpenAI, Anthropic, Gemini, Azure OpenAI, Bedrock, Mistral, DeepSeek, xAI, Cohere, Groq, OpenRouter, Together, Fireworks, Perplexity, Hugging Face, Ollama, LM Studio, vLLM and custom OpenAI-compatible endpoints. Availability is credential/provider-dependent. Discover dynamically where supported; otherwise allow configuration. Model capability claims must be truthful.

## Modules

Chat (history, streaming, files, vision, search, tools, edit/regenerate/branch/export); Model Hub/Compare; Agents (instructions, tools, memory, knowledge, budgets, permissions, triggers, traces, cancellation); Agent Teams; Tool Registry; Approval Center; Workflow Builder/runtime; Knowledge/memory; Research/Coding/Documents/Data/Creative/Audio/Video; Local AI; Integrations; Marketplace; Business; Analytics; Web/Desktop/Mobile.

## Security

Tenant isolation, RLS, server-side secrets, least privilege, validation, rate limiting, SSRF and prompt-injection defense, safe file processing, sandboxing, budgets, audit logs, approval gates, secure OAuth.

## Process

Inspect repository before edits. Preserve existing functionality. Document architecture and decision records. Implement incrementally. Every feature needs real UI/backend/database integration, validation, loading/empty/error states and docs. No fake buttons or fake production data. Track progress/changelog. Ask for approvals only for credentials, destructive changes, costs, deployment, significant decisions, or unclear requirements.

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## First task

Only inspect the repo and propose architecture/stack, MVP, database/security plans, risks and roadmap. Do not implement foundation until approval.

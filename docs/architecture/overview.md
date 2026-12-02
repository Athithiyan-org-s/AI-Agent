# Architecture Overview

Goals: secure multi-tenant AI workspace, provider portability, extensibility, bounded observable execution, cost controls, accessibility and resilience.
Logical path: clients → Next BFF → Supabase → AI gateway → durable workers → providers/approved integrations. Long work persists state and supports cancel/retry/timeout/recovery.
Phase 01 owner-approved 2026-11-28; see stack, system design and ADRs. Phase 02 implements web, TypeScript, pnpm/Turbo, Tailwind, contracts and Supabase clients.
Bounded contexts: identity/workspaces, providers/models, chat, agents, tools/approvals, knowledge, automation, integrations, billing.
Adapters declare auth, discovery, capabilities, streaming/tools/structured outputs/modalities, usage and error/retry semantics; capability-check before route.
Agent: authenticate, load version/policy, scope context, persist run, budget plan, authorize tool, approve, execute, trace, enforce limits, persist result.
Prompts, documents, model output, external responses are untrusted. Server enforces permissions. Track correlation, workspace, actor, execution, provider/model, usage, latency and terminal state; redact sensitive values.

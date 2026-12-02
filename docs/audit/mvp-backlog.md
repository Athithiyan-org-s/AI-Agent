# MVP Backlog and Release Definition

## Release goal

Deliver a secure responsive web workspace where a user can authenticate, connect eligible AI providers, discover/configure models, chat with streaming, compare multiple models, and run a narrowly bounded agent with approved tools. Supabase persists tenant-owned data.

## MVP scope (prioritized)

### P0 — foundations

- [ ] Stack and ADR approval (Phase 01).
- [ ] Reproducible development environment, type/lint/test/build pipeline.
- [ ] Supabase local/dev environments, migration workflow, generated types.
- [ ] Auth and personal workspace; workspace membership authorization.
- [ ] RLS, storage policy baseline and cross-tenant negative tests.
- [ ] Secrets/credential vault design and server-only enforcement.

### P1 — usable AI

- [ ] Provider gateway contract, connection validation, normalized streaming/errors.
- [ ] Two initial cloud adapters selected after official API/version review (recommend OpenAI + Anthropic or Gemini; final selection depends on credentials and required features).
- [ ] Manual model entry for OpenAI-compatible/custom endpoints; dynamic discovery where API supports it.
- [ ] Capability metadata, model access/health status and safe selection.
- [ ] Persistent chat, streaming, stop/cancel, edit/regenerate, history and usage.
- [ ] Side-by-side compare for 2–4 models; independent partial failures and cancellation.
- [ ] Cost tracking with source/estimate labels and budget enforcement.
- [ ] Responsive accessible application shell, empty/error/loading states.

### P2 — bounded agent

- [ ] Basic Agent Studio: instructions, selected model, approved tools, max steps/time/cost, visibility.
- [ ] Durable run records and step traces; cancellation and bounded retries.
- [ ] Small safe tool set (read-only tools first); typed input validation.
- [ ] Approval queue for any write/external/destructive action; approval bound to exact parameters.
- [ ] Audit events and user-visible execution status.

## Acceptance criteria

- Authentication and workspace access are tested.
- RLS proves user A cannot read/write user B's private workspace data.
- At least two adapters have mocked contract tests; at least one real provider call is verified when credentials are supplied.
- Streaming chat can stop, reconnect/fetch durable state, and handles provider errors/rate limits.
- Compare calls respect access, budgets and concurrency; one provider failure does not erase other results.
- Model entries show verified/discovered/manual and capability state; no fabricated availability.
- Agent execution is bounded and persisted; tool policy enforced outside model instructions.
- Approval cannot be bypassed or replayed; sensitive actions fail closed.
- Usage is recorded with provider/model and cost provenance.
- Accessibility, type/lint/unit/integration/e2e/build checks pass.

## Explicitly deferred

Multi-agent teams, visual workflows, long-term memory/knowledge ingestion, research/coding/document/data studios, image/audio/video, local/hybrid AI, browser/computer-use, integrations, marketplace, org admin, subscriptions/payments, desktop and mobile.

## Why achievable

This is a vertical slice with common reusable services: auth/tenancy, provider gateway, model catalog, chat, compare and a small agent runtime. Deferring specialized modules reduces risk while validating foundational contracts. The MVP creates durable provider/model/chat/execution interfaces that later modules can consume instead of duplicating integration logic.

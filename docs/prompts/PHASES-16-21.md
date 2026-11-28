# Sequential Implementation Prompts — Phases 16–21

Run one phase at a time. Follow AGENTS.md, the approved ADRs, and docs/roadmap.md.

## Phase 16 — Creative, audio, and video

Build capability-aware image, audio, and video modules. Support generation or processing only through verified provider adapters. Include prompt/configuration forms, job lifecycle, progress, cancellation, outputs/assets, history, export, usage, and cost where available. Never show unsupported operations as available. Validate file types and size, scan/process in isolated workers, and apply quotas.

## Phase 17 — Local AI and hybrid routing

Build local gateway configuration for Ollama, LM Studio, vLLM, and compatible endpoints. Validate endpoint reachability, discover models, expose supported capabilities, monitor health, and handle local disconnection. Implement local-only, cloud-preferred, local-preferred, hybrid, cost-aware, capability-aware, and privacy-aware routing. Do not silently send local-only data to a cloud provider. Treat the local server as a trusted endpoint only after user configuration and validation.

## Phase 18 — Integrations and marketplace foundations

Implement secure integration framework: OAuth authorization/callback/state validation, minimal scopes, token refresh, disconnect/revoke, encrypted credential references, webhook signature validation, sync jobs, and error reporting. Start with one integration selected by user value. Marketplace metadata must include publisher, version, permissions, data access, risk, review status, and update history. Do not execute arbitrary marketplace code directly in the application server. Use sandboxing and explicit installation approval.

## Phase 19 — Organizations, analytics, and billing

Implement team roles, shared resources, seat/membership controls, budgets, usage events, provider/model/agent/workflow analytics, cost reports, alerts, and audit views. Reconcile displayed metrics to persisted usage events. Record pricing source and effective dates; costs may be estimates when provider billing data is unavailable. Build subscription abstractions, but do not charge a real card or create a real subscription until payment provider, pricing, legal requirements, and explicit approval are finalized.

## Phase 20 — Desktop and mobile

Based on approved ADRs, implement desktop and mobile clients. Reuse API contracts and shared business logic where practical. Implement secure auth/session, chat, model selection, conversations, approvals, notifications, file/camera input, and local gateway access where supported. Add native permissions and platform-specific secure storage. Test actual builds and core smoke paths on each target; distinguish simulator checks from physical-device verification.

## Phase 21 — Security, reliability, and release

Perform threat-model-driven review of auth, RLS, storage, API, provider secrets, OAuth, uploads, parsing, vector retrieval, agent execution, tool permissions, workflow engine, SSRF, prompt injection, code execution, browser automation, cost abuse, rate limiting, logs, backup, and recovery.

Add security tests for horizontal/vertical privilege escalation, cross-tenant leaks, prompt injection, malicious files, unsafe URLs, token leakage, replay, infinite loops, and budget bypass. Add observability, alerts, backup/restore procedure, deployment and rollback guides, performance and accessibility checks. Fix critical/high findings or document explicit risk acceptance. Do not call the service production-ready without recorded verification.

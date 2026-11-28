# ADR-004: Agent Orchestration
Status: Proposed; owner approval pending. Date: 2026-11-28.
Context: planning, tools, memory scope, approvals, retry, cancel, traces and budgets.
Options: custom runtime; LangGraph; provider SDK agents; general framework.
Decision: custom bounded TypeScript runtime/state machine for MVP; persist runs/steps; graph later.
Pros: transparent, small dependencies, testable product policy. Cons: engineering must maintain state/recovery/graph features.
Security: model output grants no permissions; typed scoped tools; policy independent; exact-action approval; hard limits; no unrestricted shell/browser/code execution.
Cost: framework low; engineering maintenance; bound tokens/tools/steps/time/concurrency.
Migration: versioned definitions and ports allow graph engine later.

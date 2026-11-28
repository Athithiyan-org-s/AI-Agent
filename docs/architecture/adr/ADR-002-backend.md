# ADR-002: Backend and API Runtime
Status: Proposed; owner approval pending. Date: 2026-11-28.
Context: authenticated API, streaming, providers, webhooks with minimal service count.
Options: Next.js BFF; Fastify; NestJS; Edge Functions for all.
Decision: Next.js Route Handlers for MVP; portable use cases; separate durable workers. Edge Functions for short webhook/edge glue.
Pros: fewer services, shared types, integrated auth/streaming. Cons: coupled scaling; request lifecycle unsuitable for durable jobs; runtime SDK limits.
Security: authorize every route/workspace; validate, rate-limit, redact; server-only secrets; RLS.
Cost: lower early infrastructure; worker separate.
Migration: Fastify/Nest if independent scaling/runtime/service ownership justifies.

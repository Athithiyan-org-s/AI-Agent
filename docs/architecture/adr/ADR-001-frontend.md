# ADR-001: Web Frontend
Status: Proposed; owner approval pending. Date: 2026-11-28.
Context: authenticated responsive AI workspace, streaming, model compare, server operations and desktop reuse.
Options: Next.js App Router; React/Vite SPA with separate API; other React frameworks.
Decision: Next.js App Router + React + TypeScript; Route Handlers for API/stream; domain in portable packages.
Pros: routing, SSR/streaming, server operations, ecosystem. Cons: coupling and server/client complexity.
Security: server-only imports, auth/validation, no secrets in client, RLS required; avoid business logic only in Server Actions.
Cost: managed host convenience, compute/transfer costs; keep container portability.
Migration: portable contracts/domain permit transport/framework replacement.

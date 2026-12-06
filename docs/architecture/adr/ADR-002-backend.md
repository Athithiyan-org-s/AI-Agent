# ADR-002: Backend/API Runtime

Status: Accepted direction; migration in progress. The 2026-11-28 Next.js
BFF decision is revised by the owner's Python-first architecture request.

Decision: Python 3.13 and FastAPI are the target core API and business
logic runtime. Retain Next.js Route Handlers as a thin browser-facing BFF
for secure session cookies and streaming. Migrate endpoints incrementally
behind explicit server-only opt-ins, with contract parity and rollback
before cutover. Supabase Auth, Postgres, RLS and storage remain authoritative.

Separate durable workers from request handling. Introduce Go for gateway
or concurrency bottlenecks only after measurement, and Rust for isolated
execution where justified. No additional service is a release prerequisite
until its acceptance criteria are met. Edge Functions remain short glue.

See [Python-first migration](../PYTHON_FIRST_MIGRATION.md).

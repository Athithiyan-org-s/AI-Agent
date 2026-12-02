# ADR-002: Backend/API Runtime

Status: Accepted. Owner approval: 2026-11-28.Decision: Next.js Route Handlers/BFF MVP; portable use cases; separate durable workers. Edge Functions short glue only. Alternatives: Fastify/Nest/all-edge. Benefits fewer services and integrated streaming; tradeoff coupled scaling. Security: authorization, validation, rate limits, redaction, server secrets, RLS. Reconsider standalone runtime if scaling/service ownership requires.

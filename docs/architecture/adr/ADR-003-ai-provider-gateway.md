# ADR-003: AI Provider Gateway
Status: Proposed; owner approval pending. Date: 2026-11-28.
Context: provider divergence in catalog, capabilities, tools, modalities, streaming, usage and errors; BYOK and many providers required.
Options: custom adapters; AI SDK as entire abstraction; LiteLLM proxy; hosted gateway only.
Decision: platform-owned adapter/capability/routing/policy contracts. AI SDK/native SDKs optional transport. LiteLLM and hosted gateway optional.
Pros: capability/access truth and policies stay product-owned. Cons: adapter maintenance and contract testing.
Security: server-side encrypted credential refs; SSRF checks; validated options; policy and budgets; redaction.
Cost: direct BYOK; optional gateway may simplify accounts but adds pricing/dependency.
Migration: add adapters without feature rewrites; version catalog/contracts.

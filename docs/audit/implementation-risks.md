# Implementation Risks and Decision Log

## Risks

- **Scope expansion:** platform vision spans many product domains. Use phased releases and acceptance criteria; no advanced module should be added to MVP without a written trade-off.
- **Provider API divergence:** model catalog, streaming, tool calling, structured outputs and usage vary. Adapter contract tests and capability checks are mandatory.
- **Availability assumptions:** account/region/credential entitlements differ. Catalog must represent access status and discovery source, not promise universal access.
- **Durable execution complexity:** retries, leases, cancellation, duplicate side effects and recovery need a workflow engine or carefully tested queue semantics.
- **Supabase RLS complexity:** direct and indirect data paths (RPC, views, storage, realtime, vectors) can bypass intended scoping if policies are incomplete.
- **Cost volatility:** pricing changes, missing usage metadata, parallel calls and agent loops make estimates imperfect. Store pricing snapshots and estimate/reported provenance; enforce limits.
- **Security boundary:** browser, documents, model outputs, tools and custom/local endpoints are untrusted; sandbox and policy enforcement are core, not later polish.
- **Credential management:** encryption and key rotation need a deliberate vault architecture. Avoid storing keys in ordinary rows.
- **Operational burden:** worker, database, web, observability and deployment services increase cost; keep MVP modular-monolith + separate worker.
- **Client platform divergence:** desktop/mobile need native permissions and secure storage; do not promise identical functionality across platforms.
- **Unverified repo state:** connector access cannot inspect local status/tree or run CI. Audit statements are limited to remotely fetched files and PR metadata.

## Open decisions before Phase 02

1. Final web/API framework and hosting regions.
2. Durable worker provider: Trigger.dev vs Temporal (proof-of-concept, pricing, portability).
3. Provider adapter SDK policy and first two providers.
4. Credential vault/encryption design and key management.
5. Initial tool sandbox and approval model.
6. Local AI endpoint topology and SSRF/egress policy.
7. Deployment environment strategy and CI tests.
8. Retention, deletion, export and backup requirements.
9. Desktop/mobile technology and target capabilities.
10. License and contribution policy (README says no license selected).

## Risk acceptance

No critical/high risk is accepted in this phase. Each accepted exception later must include owner, expiry, compensating control and approval.

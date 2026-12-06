# 10 — Gemini-only Phase 06 Implementation Roadmap

## Owner-approved scope

Google Gemini is the sole Phase 06 provider. Start with one selected eligible text-generation model. Authenticated users supply their own Gemini API key (BYOK); existing owner credentials are restricted to approved development testing. The previous bulk-model and multi-provider integration plan is removed from the active implementation roadmap. Preserve existing code and history, but do not add or enable other providers.

## Delivery stages

1. **Scope and repository reconciliation:** inspect PR #72 if open, existing adapters, credential brokers, quota ledger, worker, registry, usage and latest CI. Preserve verified work.
2. **Secure Gemini connection (BYOK):** implement authenticated key entry, encrypted Vault storage, owner/workspace binding, verification, redacted status, rotation and revocation. No shared owner-key fallback.
3. **Gemini-only gateway:** reuse the adapter, selected-model metadata, fixed-origin production transport and claim-bound credential retrieval. Recheck independent model and billing evidence before dispatch.
4. **Free-only quotas and safe execution:** enforce atomic request/token caps, idempotency, bounded retry, streaming, cancellation and unknown-cost reconciliation. No cross-provider or alternate-credential fallback.
5. **Operational readiness:** complete Gemini metadata refresh, durable health and recovery, minimized usage and error/latency telemetry through the existing worker and caller-scoped API.
6. **Verification and approval:** run all configured exact-head CI checks and the [Gemini acceptance suite](09-testing-and-acceptance.md). Obtain explicit approval for hosted changes and bounded live free-only testing. Keep inference disabled when evidence or approval is missing.

## Definition of done

An authenticated user can securely connect their own Gemini API key and use the selected eligible Gemini text model through the verified gateway. All mandatory security, quota, streaming, accounting, regression and live acceptance gates pass. No minimum model count, additional provider account, bulk import or multimodal rollout is required for Phase 06. Later expansion requires separate owner approval.

Never commit actual secrets, silently make paid requests, weaken security gates or merge/deploy without approval.

import type { AiModel } from '@ai-platform/contracts';

// This slice has no account-level verification store or durable quota ledger.
// A catalog entry is never an executable grant. Only discovery is wired.
export function authorizeCatalogInference(_model: AiModel) {
  void _model;
  return {
    allowed: false as const,
    code: 'FREE_PROVIDER_NOT_VERIFIED' as const,
  };
}

# DeepSeek integration status

**Status: disabled pending free-only verification.**

The previous `deepseek-chat` Edge Function called the provider-specific Chat Completions endpoint directly after reading a credential from Supabase Vault. That path did not prove the endpoint's free eligibility, did not enforce Issue #2's no-paid-fallback policy, and bypassed the provider registry and quota controls.

To prevent accidental paid API usage, the Edge Function now authenticates the caller and returns HTTP 503 with code `FREE_PROVIDER_NOT_VERIFIED`. It does not read the Vault secret and does not call the provider API. The web chat surface is visibly disabled as well.

Do not deploy or enable a direct provider call as a workaround. Re-enable DeepSeek only after Issue #2 provides all of the following:

- Evidence that the exact account, model, endpoint and quota are eligible under the platform's free-only policy.
- Server-side provider registry state with a verification timestamp and evidence URL.
- A provider adapter invoked only through the shared gateway.
- Fail-closed handling for unknown, expired or exhausted free eligibility.
- Negative tests proving paid/trial/unknown endpoints cannot be called.
- Quota reservation, usage reconciliation, timeout and cancellation tests.

Existing Vault secrets may remain stored server-side, but the application must not use them until the above acceptance evidence is recorded. Rotate any credential that has been exposed in source control, logs or chat.

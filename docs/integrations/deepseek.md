# DeepSeek provider setup

This repository includes an authenticated Supabase Edge Function at `deepseek-chat`. It calls DeepSeek's OpenAI-compatible Chat Completions endpoint from the server and reads the provider credential from Supabase Vault.

## Credential setup (required)

1. Revoke any DeepSeek key that was pasted into chat, source control, an issue, or a log. Create a replacement key in the DeepSeek account console.
2. Open the Supabase project dashboard for the AI Agent project.
3. Go to **Database → Vault** and create a secret with:
   - **Name:** `deepseek_api_key`
   - **Secret:** the replacement DeepSeek API key
   - **Description:** `DeepSeek provider API credential for the AI Agent backend`
4. Do not put the key in a SQL migration, GitHub Actions variable committed to the repository, frontend environment variable, or client-side code.

The migration creates a backend-only accessor. Only the Supabase `service_role` can execute the exposed RPC; `anon`, `authenticated`, and `public` are explicitly denied.

## Deployment

Apply migration `20261202000100_deepseek_vault_secret.sql`, then deploy the `deepseek-chat` Edge Function with JWT verification enabled. Set `APP_ALLOWED_ORIGINS` to a comma-separated list of the exact application origins that may call the function (for local development, `http://localhost:3000` is the default).

The function uses the platform-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` server environment variables. It verifies the caller's session with Supabase Auth before reading the Vault secret. Never expose the service-role key or Vault accessor to a browser.

## Request

POST to `/functions/v1/deepseek-chat` with the caller's Supabase access token:

```json
{
  "model": "deepseek-flash",
  "messages": [
    { "role": "user", "content": "Hello" }
  ],
  "stream": false
}
```

Supported model IDs are `deepseek-flash` and `deepseek-v4-pro`. The function accepts text messages with `system`, `user`, and `assistant` roles, and supports optional `temperature`, `top_p`, `max_tokens`, `response_format`, `tools`, and `tool_choice` fields. Streaming is passed through as server-sent events.

## Security notes

- The API key is stored encrypted by Supabase Vault; it is not stored in a normal application table.
- The Vault secret is decrypted only inside a server-side PostgREST RPC call authenticated with the service-role key.
- The function validates the caller's Supabase session, constrains model IDs and message size, and never returns the provider key.
- Provider errors are bounded before returning to the client. Do not add request/response body or authorization-header logging.
- Rotate the Vault secret by updating the existing `deepseek_api_key` entry in Vault; no source-code change is required.

## Verification

After the secret is entered and the function is deployed, call it using an authenticated user session. A successful response should contain the DeepSeek chat-completion response, never the API key. Without the Vault secret, the function intentionally returns HTTP 503.

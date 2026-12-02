# DeepSeek local chat

The authenticated web workspace exposes a first DeepSeek chat surface at `/app/chat`.

## Request flow

1. The browser sends a chat request to the same-origin Next.js route `POST /api/ai/deepseek`.
2. The route verifies the Supabase user session using `auth.getUser()` and reads the session access token from the server-side cookie client.
3. The route forwards the request to the deployed Supabase Edge Function `deepseek-chat` with the user's bearer token and the public Supabase anon key.
4. The Edge Function reads the API credential from Supabase Vault using the server-only service role and proxies DeepSeek's Chat Completions API.
5. Server-sent event chunks are passed through to the browser and rendered incrementally.

The DeepSeek key and service-role key are never included in browser code.

## Supported model IDs

- `deepseek-flash` — current Flash API model.
- `deepseek-v4-pro` — current V4 Pro API model.

These IDs are taken from the current DeepSeek API model documentation. Do not substitute retired identifiers such as `deepseek-chat` or `deepseek-reasoner`.

## Local development

Configure the existing public application variables in `apps/web/.env.local` (or the workspace's supported env loading location):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Use the anon/publishable key only. Never place the service-role key or DeepSeek key in a `NEXT_PUBLIC_*` variable.

Run the web app using the repository's documented pnpm workspace commands, sign in with a Supabase user, and open `/app/chat`. Send a short prompt using DeepSeek Flash first. The hosted Edge Function must be deployed, the Vault secret must exist, and the Supabase project's auth session must be valid.

## Current scope

This first vertical slice supports authenticated text chat, model selection, streaming output, input validation and user-visible errors. It does not yet persist conversations/messages, support attachments or tool execution, implement cancellation/retry, or meter usage. Those remain separate chat-phase requirements.

const corsHeaders = (origin: string | null, allowedOrigin: string) => ({
  "Access-Control-Allow-Origin": origin && origin === allowedOrigin ? origin : allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

function json(body: unknown, status: number, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

Deno.serve(async (req: Request) => {
  const configuredOrigins = (Deno.env.get("APP_ALLOWED_ORIGINS") ?? "http://localhost:3000")
    .split(",").map((value) => value.trim()).filter(Boolean);
  const origin = req.headers.get("origin");
  const allowedOrigin = origin && configuredOrigins.includes(origin)
    ? origin
    : configuredOrigins[0] ?? "http://localhost:3000";
  const cors = corsHeaders(origin, allowedOrigin);

  if (origin && !configuredOrigins.includes(origin)) {
    return json({ error: "Origin not allowed" }, 403, cors);
  }
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return json({ error: "Authentication required" }, 401, cors);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return json({ error: "Provider integration is not configured" }, 503, cors);
  }

  // Verify the caller's user session; do not trust an unverified JWT payload.
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authorization },
  });
  if (!userResponse.ok) return json({ error: "Invalid or expired session" }, 401, cors);

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return json({ error: "Request body must be valid JSON" }, 400, cors);
  }

  const allowedModels = new Set(["deepseek-flash", "deepseek-v4-pro"]);
  const model = typeof input.model === "string" ? input.model : "deepseek-flash";
  if (!allowedModels.has(model)) {
    return json({ error: "Unsupported DeepSeek model" }, 400, cors);
  }
  if (!Array.isArray(input.messages) || input.messages.length < 1 || input.messages.length > 50) {
    return json({ error: "messages must contain between 1 and 50 entries" }, 400, cors);
  }

  const messages = input.messages as Array<Record<string, unknown>>;
  const validRoles = new Set(["system", "user", "assistant"]);
  for (const message of messages) {
    if (
      !message || typeof message !== "object" ||
      typeof message.role !== "string" || !validRoles.has(message.role) ||
      typeof message.content !== "string" || message.content.length > 32000
    ) {
      return json({ error: "Each message must have a supported role and text content up to 32000 characters" }, 400, cors);
    }
  }

  // The service-role credential is used only server-side to read the Vault secret.
  const secretResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/get_deepseek_api_key`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!secretResponse.ok) {
    return json({ error: "Unable to access the configured provider credential" }, 503, cors);
  }

  const apiKey = await secretResponse.json();
  if (typeof apiKey !== "string" || apiKey.length < 10) {
    return json({ error: "DeepSeek credential is not configured in Supabase Vault" }, 503, cors);
  }

  const providerPayload: Record<string, unknown> = {
    model,
    messages,
    stream: input.stream === true,
  };
  for (const field of ["temperature", "top_p", "max_tokens", "response_format", "tools", "tool_choice"]) {
    if (input[field] !== undefined) providerPayload[field] = input[field];
  }

  const providerResponse = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(providerPayload),
  });

  if (!providerResponse.ok) {
    // Return provider status and a bounded error body, never request headers or credentials.
    const errorBody = await providerResponse.text();
    return json({
      error: "DeepSeek request failed",
      provider_status: providerResponse.status,
      details: errorBody.slice(0, 2000),
    }, providerResponse.status, cors);
  }

  if (input.stream === true) {
    return new Response(providerResponse.body, {
      status: providerResponse.status,
      headers: {
        ...cors,
        "Content-Type": providerResponse.headers.get("Content-Type") ?? "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  }

  const responseBody = await providerResponse.text();
  return new Response(responseBody, {
    status: providerResponse.status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
});

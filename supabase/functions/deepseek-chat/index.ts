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

/**
 * Fail closed until Issue #2 supplies verified free-only eligibility and routing.
 * This endpoint must not call the provider-specific paid-capable API directly.
 */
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
  if (!supabaseUrl || !anonKey) {
    return json({ error: "Provider integration is not configured" }, 503, cors);
  }

  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: authorization },
  });
  if (!userResponse.ok) return json({ error: "Invalid or expired session" }, 401, cors);

  return json({
    code: "FREE_PROVIDER_NOT_VERIFIED",
    error: "AI provider execution is temporarily disabled until free-only eligibility is verified and enforced by the provider gateway.",
  }, 503, cors);
});

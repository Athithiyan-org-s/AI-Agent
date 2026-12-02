import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const allowedModels = new Set(['deepseek-flash', 'deepseek-v4-pro']);
const maxMessages = 50;
const maxMessageLength = 32_000;

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: userData, error: userError }, { data: sessionData }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.auth.getSession(),
  ]);
  if (userError || !userData.user || !sessionData.session?.access_token) {
    return NextResponse.json({ error: 'Sign in to use AI chat.' }, { status: 401 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const body = input as Record<string, unknown>;
  const model = typeof body.model === 'string' ? body.model : 'deepseek-flash';
  if (!allowedModels.has(model)) {
    return NextResponse.json({ error: 'Unsupported DeepSeek model.' }, { status: 400 });
  }
  if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > maxMessages) {
    return NextResponse.json({ error: 'Provide between 1 and 50 messages.' }, { status: 400 });
  }
  const messages = body.messages as Array<Record<string, unknown>>;
  const roles = new Set(['system', 'user', 'assistant']);
  if (messages.some((message) =>
    !message || typeof message !== 'object' ||
    typeof message.role !== 'string' || !roles.has(message.role) ||
    typeof message.content !== 'string' || message.content.length > maxMessageLength
  )) {
    return NextResponse.json({ error: 'Messages must have a supported role and text content up to 32,000 characters.' }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${supabaseUrl}/functions/v1/deepseek-chat`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${sessionData.session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: body.stream === true,
        ...(typeof body.max_tokens === 'number' ? { max_tokens: body.max_tokens } : {}),
        ...(typeof body.temperature === 'number' ? { temperature: body.temperature } : {}),
      }),
      cache: 'no-store',
    });

    const headers = new Headers({ 'Cache-Control': 'no-store' });
    const contentType = upstream.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: 'Could not reach the DeepSeek service. Please try again.' }, { status: 502 });
  }
}

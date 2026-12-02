import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { safeNextPath } from '@/server/auth-redirect';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  if (!code)
    return NextResponse.redirect(
      new URL('/auth/error?reason=missing', url.origin),
    );
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error)
    return NextResponse.redirect(
      new URL('/auth/error?reason=expired', url.origin),
    );
  const destination = safeNextPath(url.searchParams.get('next'));
  if (new URL(destination, url.origin).pathname === '/auth/verified') {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email_confirmed_at)
      return NextResponse.redirect(
        new URL('/auth/error?reason=unverified', url.origin),
      );
  }
  return NextResponse.redirect(new URL(destination, url.origin));
}

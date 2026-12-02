import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (request.nextUrl.pathname.startsWith('/app') && !user) {
    const target = new URL('/login', request.url);
    target.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(target);
  }
  if (user && ['/login', '/signup'].includes(request.nextUrl.pathname))
    return NextResponse.redirect(new URL('/app', request.url));
  return response;
}
export const config = { matcher: ['/app/:path*', '/login', '/signup'] };

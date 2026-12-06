// Called only by the server route; configuration and tokens are passed in.
import { NextResponse } from 'next/server';
import { z } from 'zod';

const schema = z.object({
  profile: z
    .object({
      user_id: z.string().uuid(),
      display_name: z.string().nullable(),
      avatar_path: z.string().nullable(),
      preferences: z.custom<unknown>((value) => value !== undefined),
      updated_at: z.string(),
    })
    .nullable(),
});

export async function readPythonProfile(
  origin: string,
  userId: string,
  token: string,
) {
  const fail = (status: number) =>
    NextResponse.json(
      { error: status === 401 ? 'Unauthorized' : 'Profile fetch failed' },
      { status, headers: { 'Cache-Control': 'no-store' } },
    );
  try {
    const url = new URL(origin);
    if (
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash ||
      (url.protocol !== 'https:' &&
        !(
          url.protocol === 'http:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        ))
    )
      return fail(503);

    const response = await fetch(new URL('/v1/profile', url), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return fail(response.status === 401 ? 401 : 503);
    const data = schema.safeParse(await response.json());
    if (
      !data.success ||
      (data.data.profile && data.data.profile.user_id !== userId)
    )
      return fail(502);
    return NextResponse.json(data.data, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return fail(503);
  }
}

// Thin server-only compatibility transport for the Python avatar lifecycle.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { privateCoreOrigin } from './python-core';

const failure = z.object({
  error: z.string(),
  cleanupPending: z.boolean().optional(),
});
const uploaded = z.object({
  avatarPath: z.string(),
  cleanupPending: z.boolean(),
});
const removed = z.object({
  ok: z.literal(true),
  cleanupPending: z.boolean().optional(),
});

export async function mutatePythonAvatar(
  origin: string,
  userId: string,
  token: string,
  method: 'POST' | 'DELETE',
  bytes?: Uint8Array<ArrayBuffer>,
) {
  const unknown = () =>
    NextResponse.json(
      {
        error: 'Avatar update could not be confirmed. Refresh before retrying.',
        cleanupPending: true,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  try {
    const response = await fetch(
      new URL('/internal/profile/avatar', privateCoreOrigin(origin)),
      {
        method,
        headers: {
          Authorization: 'Bearer ' + token,
          ...(bytes ? { 'Content-Type': 'application/octet-stream' } : {}),
        },
        ...(bytes ? { body: bytes } : {}),
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(65_000),
      },
    );
    const value: unknown = await response.json();
    if (response.status === 401)
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    if (!response.ok) {
      const parsed = failure.safeParse(value);
      if (parsed.success && [400, 409, 503].includes(response.status)) {
        const error =
          response.status === 409
            ? 'Avatar changed in another session. Refresh before retrying.'
            : response.status === 400
              ? 'Upload failed'
              : 'Avatar update could not be confirmed. Refresh before retrying.';
        return NextResponse.json(
          {
            error,
            cleanupPending:
              parsed.data.cleanupPending ?? response.status === 503,
          },
          {
            status: response.status,
            headers: { 'Cache-Control': 'no-store' },
          },
        );
      }
      return unknown();
    }
    const parsed =
      method === 'POST'
        ? uploaded.safeParse(value)
        : removed.safeParse(value);
    if (response.status !== 200 || !parsed.success) return unknown();
    if (
      'avatarPath' in parsed.data &&
      (!parsed.data.avatarPath.startsWith(userId + '/') ||
        !/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(
          parsed.data.avatarPath.slice(userId.length + 1),
        ))
    )
      return unknown();
    return NextResponse.json(parsed.data, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return unknown();
  }
}

// Thin server-only compatibility transport for the Python avatar lifecycle.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { privateCoreOrigin } from './python-core';
import { boundedText } from './ai/python-offline';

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


// The existing response shape is retained; ownership and signing are Python-owned.
export async function readPythonAvatar(
  origin: string,
  storageOrigin: string,
  userId: string,
  token: string,
) {
  const fail = (status: number) =>
    NextResponse.json(
      { error: status === 401 ? 'Unauthorized' : 'Avatar unavailable' },
      { status, headers: { 'Cache-Control': 'no-store' } },
    );
  try {
    const response = await fetch(
      new URL('/internal/profile/avatar', privateCoreOrigin(origin)),
      {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(18_000),
      },
    );
    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined);
      return fail([400, 401].includes(response.status) ? response.status : 503);
    }
    const parsed = z
      .object({ signedUrl: z.string().max(8192).nullable() })
      .strict()
      .safeParse(JSON.parse(await boundedText(response, 8192)));
    if (!parsed.success) return fail(502);
    if (parsed.data.signedUrl) {
      const url = new URL(parsed.data.signedUrl);
      const storage = privateCoreOrigin(storageOrigin);
      const prefix = '/storage/v1/object/sign/profile-avatars/' + userId + '/';
      const parameters = [...url.searchParams.entries()];
      if (
        url.origin !== storage.origin ||
        url.username ||
        url.password ||
        url.hash ||
        !url.pathname.startsWith(prefix) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/.test(
          url.pathname.slice(prefix.length),
        ) ||
        parameters.length !== 1 ||
        parameters[0]?.[0] !== 'token' ||
        !/^[A-Za-z0-9_.-]{1,4096}$/.test(parameters[0][1])
      )
        return fail(502);
    }
    return NextResponse.json(parsed.data, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return fail(503);
  }
}

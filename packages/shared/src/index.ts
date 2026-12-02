import { requestIdSchema } from '@ai-platform/contracts';
export function jsonSuccess<T>(data: T, o: { requestId?: string } = {}) {
  return Response.json(
    { data, ...(o.requestId ? { requestId: o.requestId } : {}) },
    { headers: o.requestId ? { 'x-request-id': o.requestId } : undefined },
  );
}
export function jsonError(
  code: string,
  message: string,
  status: number,
  o: { requestId?: string } = {},
) {
  const id =
    o.requestId && requestIdSchema.safeParse(o.requestId).success
      ? o.requestId
      : undefined;
  return Response.json(
    { error: { code, message, ...(id ? { requestId: id } : {}) } },
    { status, headers: id ? { 'x-request-id': id } : undefined },
  );
}
export function safeErrorMessage(e: unknown) {
  return e instanceof Error ? e.message : 'Unexpected error';
}

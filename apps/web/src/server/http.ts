import { randomUUID } from 'node:crypto';
export function requestIdFor(r: Request) {
  const v = r.headers.get('x-request-id');
  return v && /^[a-zA-Z0-9._-]{1,128}$/.test(v) ? v : randomUUID();
}

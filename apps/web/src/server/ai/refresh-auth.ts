import { createHash, timingSafeEqual } from 'node:crypto';

export function isCatalogRefreshAuthorized(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret || secret.length < 32 || !authorization) return false;
  if (authorization.length > 1024) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(authorization), hash('Bearer ' + secret));
}

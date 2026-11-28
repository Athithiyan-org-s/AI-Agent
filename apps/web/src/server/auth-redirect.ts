const FALLBACK_PATH = '/app';
const REDIRECT_ORIGIN = 'https://local-redirect.invalid';

export function safeNextPath(value: string | null): string {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return FALLBACK_PATH;
  }

  try {
    const destination = new URL(value, REDIRECT_ORIGIN);
    if (destination.origin !== REDIRECT_ORIGIN) return FALLBACK_PATH;
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return FALLBACK_PATH;
  }
}

const FALLBACK_PATH = '/app';
const REDIRECT_ORIGIN = 'https://local-redirect.invalid';

function hasControlCharacters(value: string): boolean {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code <= 0x1f || code === 0x7f;
  });
}

export function safeNextPath(value: string | null): string {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    hasControlCharacters(value)
  ) {
    return FALLBACK_PATH;
  }

  try {
    const destination = new URL(value, REDIRECT_ORIGIN);
    if (
      destination.origin !== REDIRECT_ORIGIN ||
      destination.pathname.startsWith('//')
    ) {
      return FALLBACK_PATH;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return FALLBACK_PATH;
  }
}

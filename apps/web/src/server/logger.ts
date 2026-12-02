type Level = 'debug' | 'info' | 'warn' | 'error';
const sensitive =
  /token|secret|password|authorization|api.?key|service.?role|cookie/i;
function redact(v: unknown, k = ''): unknown {
  if (sensitive.test(k)) return '[REDACTED]';
  if (v instanceof Error) return { name: v.name, message: v.message };
  if (Array.isArray(v)) return v.map((x) => redact(x));
  if (v && typeof v === 'object')
    return Object.fromEntries(
      Object.entries(v).map(([a, b]) => [a, redact(b, a)]),
    );
  return v;
}
export function log(
  level: Level,
  message: string,
  fields: Record<string, unknown> = {},
) {
  const s = JSON.stringify({
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(redact(fields) as object),
  });
  if (level === 'error') console.error(s);
  else if (level === 'warn') console.warn(s);
  else console.log(s);
}

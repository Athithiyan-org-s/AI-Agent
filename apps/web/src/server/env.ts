import { z } from 'zod';

const schema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
});

export type PublicEnv = z.infer<typeof schema>;

export function validatePublicEnv(
  input: Record<string, string | undefined>,
): PublicEnv {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      'Invalid environment: ' +
        [
          ...new Set(parsed.error.issues.map((issue) => issue.path.join('.'))),
        ].join(', '),
    );
  }
  return parsed.data;
}

// Access each public variable directly so Next.js can inline these values into
// the browser bundle. Passing process.env as a whole is not statically replaced.
export function getPublicEnv() {
  return validatePublicEnv({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
}

export function assertSupabaseConfigured() {
  const env = getPublicEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      'Missing required environment variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY',
    );
  }
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

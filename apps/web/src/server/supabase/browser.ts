'use client';
import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '@ai-platform/db/types';
import { assertSupabaseConfigured } from '../env';
export function createSupabaseBrowserClient() {
  const { url, anonKey } = assertSupabaseConfigured();
  return createBrowserClient<Database, 'public'>(url, anonKey);
}

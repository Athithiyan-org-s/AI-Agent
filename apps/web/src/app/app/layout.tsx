import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/server/supabase/server';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');
  if (!user.email_confirmed_at) redirect('/auth/error?reason=unverified');

  return children;
}

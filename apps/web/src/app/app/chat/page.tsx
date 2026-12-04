import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/server/supabase/server';
import { DeepSeekChat } from './chat-client';

export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  return <DeepSeekChat />;
}

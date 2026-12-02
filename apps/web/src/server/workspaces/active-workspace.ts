import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function getActiveWorkspaceId() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const cookieStore = await cookies();
  const requested = cookieStore.get('active-workspace')?.value;
  if (requested) {
    const { data: membership } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('workspace_id', requested)
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();
    if (membership) return membership.workspace_id;
  }

  const { data: fallback } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .order('joined_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return fallback?.workspace_id || null;
}

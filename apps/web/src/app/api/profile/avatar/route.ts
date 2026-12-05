import { NextResponse } from 'next/server';
import { getAvatarFormat } from '@/server/avatar-image';
import { createSupabaseServerClient } from '@/server/supabase/server';

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: profile } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!profile?.avatar_path) return NextResponse.json({ signedUrl: null });
  const { data, error } = await supabase.storage
    .from('profile-avatars')
    .createSignedUrl(profile.avatar_path, 3600);
  if (error)
    return NextResponse.json({ error: 'Avatar unavailable' }, { status: 400 });
  return NextResponse.json({ signedUrl: data.signedUrl });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const file = form?.get('avatar');
  if (!(file instanceof File))
    return NextResponse.json({ error: 'File required' }, { status: 400 });
  if (file.size > 2_097_152) {
    return NextResponse.json(
      { error: 'PNG/JPEG/WebP up to 2 MB only' },
      { status: 400 },
    );
  }
  const format = getAvatarFormat(new Uint8Array(await file.arrayBuffer()));
  if (!format)
    return NextResponse.json(
      { error: 'PNG/JPEG/WebP up to 2 MB only' },
      { status: 400 },
    );
  const { data: previous } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .maybeSingle();
  const path = `${user.id}/${crypto.randomUUID()}.${format.extension}`;
  const { error } = await supabase.storage
    .from('profile-avatars')
    .upload(path, file, { contentType: format.contentType, upsert: false });
  if (error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 400 });
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ avatar_path: path })
    .eq('user_id', user.id);
  if (profileError) {
    await supabase.storage.from('profile-avatars').remove([path]);
    return NextResponse.json(
      { error: 'Profile update failed' },
      { status: 400 },
    );
  }
  if (previous?.avatar_path) {
    await supabase.storage
      .from('profile-avatars')
      .remove([previous.avatar_path]);
  }
  return NextResponse.json({ avatarPath: path });
}

export async function DELETE() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: profile } = await supabase
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .single();
  if (profile?.avatar_path) {
    await supabase.storage
      .from('profile-avatars')
      .remove([profile.avatar_path]);
  }
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_path: null })
    .eq('user_id', user.id);
  if (error)
    return NextResponse.json({ error: 'Remove failed' }, { status: 400 });
  return NextResponse.json({ ok: true });
}

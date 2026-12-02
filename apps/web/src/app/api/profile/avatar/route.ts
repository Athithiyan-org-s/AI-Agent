import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/server/supabase/server';
export async function GET() {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: p } = await s
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!p?.avatar_path) return NextResponse.json({ signedUrl: null });
  const { data, error } = await s.storage
    .from('profile-avatars')
    .createSignedUrl(p.avatar_path, 3600);
  if (error)
    return NextResponse.json({ error: 'Avatar unavailable' }, { status: 400 });
  return NextResponse.json({ signedUrl: data.signedUrl });
}
export async function POST(req: Request) {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('avatar');
  if (!(file instanceof File))
    return NextResponse.json({ error: 'File required' }, { status: 400 });
  if (
    file.size > 2097152 ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
  )
    return NextResponse.json(
      { error: 'PNG/JPEG/WebP up to 2 MB only' },
      { status: 400 },
    );
  const { data: previous } = await s
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .maybeSingle();
  const ext =
      file.type === 'image/png'
        ? 'png'
        : file.type === 'image/jpeg'
          ? 'jpg'
          : 'webp',
    path = user.id + '/' + crypto.randomUUID() + '.' + ext;
  const { error } = await s.storage
    .from('profile-avatars')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error)
    return NextResponse.json({ error: 'Upload failed' }, { status: 400 });
  const { error: dbError } = await s
    .from('profiles')
    .update({ avatar_path: path })
    .eq('user_id', user.id);
  if (dbError) {
    await s.storage.from('profile-avatars').remove([path]);
    return NextResponse.json(
      { error: 'Profile update failed' },
      { status: 400 },
    );
  }
  if (previous?.avatar_path)
    await s.storage.from('profile-avatars').remove([previous.avatar_path]);
  return NextResponse.json({ avatarPath: path });
}
export async function DELETE() {
  const s = await createSupabaseServerClient();
  const {
    data: { user },
  } = await s.auth.getUser();
  if (!user)
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { data: p } = await s
    .from('profiles')
    .select('avatar_path')
    .eq('user_id', user.id)
    .single();
  if (p?.avatar_path)
    await s.storage.from('profile-avatars').remove([p.avatar_path]);
  const { error } = await s
    .from('profiles')
    .update({ avatar_path: null })
    .eq('user_id', user.id);
  if (error)
    return NextResponse.json({ error: 'Remove failed' }, { status: 400 });
  return NextResponse.json({ ok: true });
}

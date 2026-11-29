'use client';

import { useCallback, useEffect, useState } from 'react';

export default function Profile() {
  const [name, setName] = useState('');
  const [prefs, setPrefs] = useState('{}');
  const [avatar, setAvatar] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [msg, setMsg] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErr('');
    setLoadError(false);
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load profile.');
      setName(data.profile?.display_name || '');
      setPrefs(JSON.stringify(data.profile?.preferences || {}, null, 2));
      setAvatar(data.profile?.avatar_path || '');
      try {
        const avatarResponse = await fetch('/api/profile/avatar');
        const avatarData = await avatarResponse.json();
        if (avatarResponse.ok) setAvatarUrl(avatarData.signedUrl || '');
      } catch {
        // Avatar preview is optional; the profile itself remains usable.
        setAvatarUrl('');
      }
    } catch (cause) {
      setLoadError(true);
      setErr(cause instanceof Error ? cause.message : 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadProfile(); }, [loadProfile]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setErr('');
    setMsg('');
    let preferences: unknown;
    try {
      preferences = JSON.parse(prefs);
    } catch {
      setErr('Preferences must be valid JSON.');
      return;
    }
    if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) {
      setErr('Preferences must be a JSON object.');
      return;
    }

    setBusy('save');
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: name, preferences }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save profile.');
      setMsg('Profile saved.');
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Could not save profile.');
    } finally {
      setBusy('');
    }
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || busy) return;
    setErr('');
    setMsg('');
    setBusy('upload');
    try {
      const form = new FormData();
      form.set('avatar', file);
      const response = await fetch('/api/profile/avatar', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Avatar upload failed.');
      setAvatar(data.avatarPath);
      const avatarResponse = await fetch('/api/profile/avatar');
      const avatarData = await avatarResponse.json();
      if (!avatarResponse.ok) throw new Error(avatarData.error || 'Avatar uploaded, but preview could not be refreshed.');
      setAvatarUrl(avatarData.signedUrl || '');
      setMsg('Avatar uploaded.');
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Avatar upload failed.');
    } finally {
      setBusy('');
      event.target.value = '';
    }
  }

  async function removeAvatar() {
    if (!avatar || busy) return;
    setErr('');
    setMsg('');
    setBusy('remove');
    try {
      const response = await fetch('/api/profile/avatar', { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not remove avatar.');
      setAvatar('');
      setAvatarUrl('');
      setMsg('Avatar removed.');
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Could not remove avatar.');
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="app-page">
      <section className="dashboard">
        <h2>Profile details</h2>
        {loading && <p role="status" aria-live="polite">Loading profile…</p>}
        {!loading && loadError && err && (
          <div className="feedback feedback-error" role="alert">
            <div><strong>Profile could not be loaded.</strong><p>{err}</p></div>
            <button className="secondary" type="button" onClick={() => void loadProfile()} disabled={loading}>Retry</button>
          </div>
        )}
        {!loading && (
          <form className="auth-form dashboard-card" onSubmit={save}>
            <label>Display name<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={120} /></label>
            <label>Preferences JSON<textarea rows={6} value={prefs} onChange={(event) => setPrefs(event.target.value)} spellCheck={false} /></label>
            <label>Avatar (PNG, JPEG, WebP; 2 MB max)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} disabled={Boolean(busy)} /></label>
            {avatar && (
              <div className="avatar-preview">
                {avatarUrl && <img src={avatarUrl} alt="Profile avatar" width={72} height={72} />}
                <p className="muted">Avatar stored: {avatar}</p>
                <button type="button" className="secondary" onClick={() => void removeAvatar()} disabled={Boolean(busy)}>
                  {busy === 'remove' ? 'Removing…' : 'Remove avatar'}
                </button>
              </div>
            )}
            <button className="primary" disabled={Boolean(busy)}>
              {busy === 'save' ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        )}
        {msg && <p role="status" className="feedback feedback-success">{msg}</p>}
        {err && !loading && !loadError && <p role="alert" className="feedback feedback-error">{err}</p>}
      </section>
    </section>
  );
}

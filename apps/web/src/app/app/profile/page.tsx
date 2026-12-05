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
  const [avatarPreviewFailed, setAvatarPreviewFailed] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setErr('');
    setLoadError(false);
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not load profile.');
      setName(data.profile?.display_name || '');
      setPrefs(JSON.stringify(data.profile?.preferences || {}, null, 2));
      setAvatar(data.profile?.avatar_path || '');
      try {
        const avatarResponse = await fetch('/api/profile/avatar');
        const avatarData = await avatarResponse.json();
        if (avatarResponse.ok) setAvatarUrl(avatarData.signedUrl || '');
        else setAvatarUrl('');
      } catch {
        // Avatar preview is optional; the profile itself remains usable.
        setAvatarUrl('');
        setAvatarPreviewFailed(false);
      }
    } catch (cause) {
      setLoadError(true);
      setErr(
        cause instanceof Error ? cause.message : 'Could not load profile.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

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
    if (
      !preferences ||
      typeof preferences !== 'object' ||
      Array.isArray(preferences)
    ) {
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
      if (!response.ok)
        throw new Error(data.error || 'Could not save profile.');
      setMsg('Profile saved.');
    } catch (cause) {
      setErr(
        cause instanceof Error ? cause.message : 'Could not save profile.',
      );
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
      const response = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Avatar upload failed.');
      setAvatar(data.avatarPath);
      // Upload success is independent of signed-preview refresh. A preview error
      // must not incorrectly report that the upload itself failed.
      try {
        const avatarResponse = await fetch('/api/profile/avatar');
        const avatarData = await avatarResponse.json();
        if (!avatarResponse.ok) throw new Error('Preview refresh failed');
        setAvatarUrl(avatarData.signedUrl || '');
        setAvatarPreviewFailed(false);
        setMsg(
          data.cleanupPending
            ? 'Avatar uploaded. Previous storage cleanup could not be confirmed.'
            : 'Avatar uploaded.',
        );
      } catch {
        setAvatarUrl('');
        setAvatarPreviewFailed(false);
        setMsg('Avatar uploaded, but its preview could not be refreshed.');
      }
    } catch (cause) {
      setErr(cause instanceof Error ? cause.message : 'Avatar upload failed.');
    } finally {
      setBusy('');
      event.target.value = '';
    }
  }

  async function removeAvatar() {
    if (
      !avatar ||
      busy ||
      !window.confirm(
        'Remove your profile avatar? This cannot be undone from this screen.',
      )
    )
      return;
    setErr('');
    setMsg('');
    setBusy('remove');
    try {
      const response = await fetch('/api/profile/avatar', { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not remove avatar.');
      setAvatar('');
      setAvatarUrl('');
      setMsg(
        data.cleanupPending
          ? 'Avatar removed from your profile. Storage cleanup could not be confirmed.'
          : 'Avatar removed.',
      );
    } catch (cause) {
      setErr(
        cause instanceof Error ? cause.message : 'Could not remove avatar.',
      );
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="app-page">
      <section className="dashboard">
        <h2>Profile details</h2>
        {loading && (
          <p role="status" aria-live="polite">
            Loading profile…
          </p>
        )}
        {!loading && loadError && err && (
          <div className="feedback feedback-error" role="alert">
            <div>
              <strong>Profile could not be loaded.</strong>
              <p>{err}</p>
            </div>
            <button
              className="secondary"
              type="button"
              onClick={() => void loadProfile()}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}
        {!loading && !loadError && (
          <form
            className="auth-form dashboard-card profile-form"
            onSubmit={save}
            aria-busy={Boolean(busy)}
          >
            <div className="profile-section-heading">
              <h3>Account information</h3>
              <p className="muted">
                Your display name is used across the platform.
              </p>
            </div>
            <label>
              Display name
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErr('');
                  setMsg('');
                }}
                required
                maxLength={120}
                autoComplete="name"
              />
            </label>
            <div className="profile-section-heading">
              <h3>Preferences</h3>
              <p className="muted">
                Advanced settings are stored as a JSON object. Only keys
                supported by the application have an effect.
              </p>
            </div>
            <div className="profile-preferences-control">
              <label htmlFor="profile-preferences">Preferences JSON</label>
              <textarea
                id="profile-preferences"
                rows={8}
                value={prefs}
                onChange={(event) => {
                  setPrefs(event.target.value);
                  setErr('');
                  setMsg('');
                }}
                spellCheck={false}
                aria-describedby="profile-preferences-help"
              />
              <small id="profile-preferences-help" className="muted">
                Use valid JSON with an object at the top level.
              </small>
              <button
                type="button"
                className="secondary profile-format-button"
                onClick={() => {
                  try {
                    const value = JSON.parse(prefs);
                    if (
                      !value ||
                      typeof value !== 'object' ||
                      Array.isArray(value)
                    ) {
                      setErr('Preferences must be a JSON object.');
                      return;
                    }
                    setPrefs(JSON.stringify(value, null, 2));
                    setErr('');
                    setMsg('Preferences formatted.');
                  } catch {
                    setErr('Preferences must be valid JSON before formatting.');
                  }
                }}
              >
                Format JSON
              </button>
            </div>
            <div className="profile-section-heading">
              <h3>Profile avatar</h3>
              <p className="muted">
                PNG, JPEG or WebP. Maximum file size: 2 MB.
              </p>
            </div>
            <label>
              Upload avatar
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={upload}
                disabled={Boolean(busy)}
                aria-describedby="profile-avatar-help"
              />
            </label>
            <small id="profile-avatar-help" className="muted">
              Uploading replaces your current avatar.
            </small>
            {avatar && (
              <div className="avatar-preview">
                {avatarUrl && !avatarPreviewFailed ? (
                  <img
                    src={avatarUrl}
                    alt="Profile avatar preview"
                    width={72}
                    height={72}
                    onError={() => setAvatarPreviewFailed(true)}
                  />
                ) : (
                  <div
                    className="avatar-placeholder"
                    aria-label="Avatar preview unavailable"
                  >
                    Avatar
                  </div>
                )}
                <p className="muted">A profile avatar is currently set.</p>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void removeAvatar()}
                  disabled={Boolean(busy)}
                >
                  {busy === 'remove' ? 'Removing…' : 'Remove avatar'}
                </button>
              </div>
            )}
            <button className="primary" disabled={Boolean(busy)}>
              {busy === 'save' ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        )}
        {msg && (
          <p role="status" className="feedback feedback-success">
            {msg}
          </p>
        )}
        {err && !loading && !loadError && (
          <p role="alert" className="feedback feedback-error">
            {err}
          </p>
        )}
      </section>
    </section>
  );
}

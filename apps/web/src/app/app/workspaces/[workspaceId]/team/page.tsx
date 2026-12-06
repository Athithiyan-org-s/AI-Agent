'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

type Member = {
  user_id: string;
  role: string;
  status: string;
  joined_at?: string;
};
type Invitation = {
  id: string;
  invited_email: string;
  role: string;
  expires_at: string;
};

export default function Team({
  params,
}: {
  params: Promise<{ workspaceId: string }>;
}) {
  const [workspaceId, setWorkspaceId] = useState('');
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [invitationError, setInvitationError] = useState('');
  const [invitationLoading, setInvitationLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const workspaceIdRef = useRef('');
  const loadRequestId = useRef(0);
  const invitationRequestId = useRef(0);
  const mutationRequestId = useRef(0);
  const mutationBusyRef = useRef(false);

  function isCurrentMutation(requestId: number, targetWorkspaceId: string) {
    return (
      mutationRequestId.current === requestId &&
      workspaceIdRef.current === targetWorkspaceId
    );
  }

  useEffect(() => {
    let active = true;
    params.then((value) => {
      if (active) setWorkspaceId(value.workspaceId);
    });
    return () => {
      active = false;
    };
  }, [params]);

  useEffect(() => {
    workspaceIdRef.current = workspaceId;
    mutationRequestId.current += 1;
    mutationBusyRef.current = false;
    setBusyId('');
    setInvitationLoading(false);
    setMessage('');
    setError('');
    setPreview('');
  }, [workspaceId]);

  const loadTeam = useCallback(async () => {
    if (!workspaceId) return;
    const requestId = ++loadRequestId.current;
    setLoading(true);
    setError('');
    setLoadError(false);
    setInvitationError('');
    try {
      const [memberResult, invitationResult] = await Promise.allSettled([
        fetch('/api/workspaces/' + workspaceId + '/members'),
        fetch('/api/workspaces/' + workspaceId + '/invitations'),
      ]);
      if (
        requestId !== loadRequestId.current ||
        workspaceIdRef.current !== workspaceId
      )
        return;
      if (memberResult.status === 'rejected') throw memberResult.reason;
      const memberResponse = memberResult.value;
      const memberData = await memberResponse.json();
      if (!memberResponse.ok)
        throw new Error(memberData.error || 'Could not load members.');
      if (
        requestId !== loadRequestId.current ||
        workspaceIdRef.current !== workspaceId
      )
        return;
      setMembers(memberData.members || []);
      try {
        if (invitationResult.status === 'rejected')
          throw invitationResult.reason;
        const invitationResponse = invitationResult.value;
        const invitationData = await invitationResponse.json();
        if (!invitationResponse.ok)
          throw new Error(
            invitationData.error || 'Could not load invitations.',
          );
        if (
          requestId === loadRequestId.current &&
          workspaceIdRef.current === workspaceId
        )
          setInvitations(invitationData.invitations || []);
      } catch (invitationCause) {
        if (
          requestId === loadRequestId.current &&
          workspaceIdRef.current === workspaceId
        )
          setInvitationError(
            invitationCause instanceof Error
              ? invitationCause.message
              : 'Could not load invitations.',
          );
      }
    } catch (cause) {
      if (
        requestId === loadRequestId.current &&
        workspaceIdRef.current === workspaceId
      ) {
        setLoadError(true);
        setError(
          cause instanceof Error ? cause.message : 'Could not load team.',
        );
      }
    } finally {
      if (
        requestId === loadRequestId.current &&
        workspaceIdRef.current === workspaceId
      )
        setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    void loadTeam();
    return () => {
      loadRequestId.current += 1;
      invitationRequestId.current += 1;
    };
  }, [loadTeam]);

  const retryInvitations = useCallback(async () => {
    if (!workspaceId || invitationLoading) return;
    const requestId = ++invitationRequestId.current;
    const targetWorkspaceId = workspaceId;
    setInvitationLoading(true);
    setInvitationError('');
    try {
      const response = await fetch(
        '/api/workspaces/' + workspaceId + '/invitations',
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Could not load invitations.');
      if (
        requestId === invitationRequestId.current &&
        workspaceIdRef.current === targetWorkspaceId
      )
        setInvitations(data.invitations || []);
    } catch (cause) {
      if (
        requestId === invitationRequestId.current &&
        workspaceIdRef.current === targetWorkspaceId
      )
        setInvitationError(
          cause instanceof Error
            ? cause.message
            : 'Could not load invitations.',
        );
    } finally {
      if (
        requestId === invitationRequestId.current &&
        workspaceIdRef.current === targetWorkspaceId
      )
        setInvitationLoading(false);
    }
  }, [workspaceId, invitationLoading]);

  async function invite(event: React.FormEvent) {
    event.preventDefault();
    if (busyId || mutationBusyRef.current) return;
    setError('');
    setMessage('');
    const targetWorkspaceId = workspaceId;
    const requestId = ++mutationRequestId.current;
    mutationBusyRef.current = true;
    setBusyId('create');
    try {
      const response = await fetch(
        '/api/workspaces/' + targetWorkspaceId + '/invitations',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, role }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Invitation failed.');
      if (!isCurrentMutation(requestId, targetWorkspaceId)) return;
      setInvitationError('');
      setMessage(
        data.delivery === 'sent'
          ? 'Invitation email sent successfully.'
          : data.delivery === 'failed'
            ? 'Invitation was created, but delivery failed. Use the resend action after checking email configuration.'
            : 'Invitation created; email delivery is not configured.',
      );
      setPreview(data.developmentPreviewUrl || '');
      setEmail('');
      if (data.invitation)
        setInvitations((current) => [data.invitation, ...current]);
    } catch (cause) {
      if (isCurrentMutation(requestId, targetWorkspaceId))
        setError(cause instanceof Error ? cause.message : 'Invitation failed.');
    } finally {
      if (isCurrentMutation(requestId, targetWorkspaceId)) {
        mutationBusyRef.current = false;
        setBusyId('');
      }
    }
  }

  async function updateRole(userId: string, newRole: string) {
    const actionId = 'role:' + userId;
    if (
      busyId ||
      mutationBusyRef.current ||
      newRole === members.find((member) => member.user_id === userId)?.role
    )
      return;
    setError('');
    setMessage('');
    const targetWorkspaceId = workspaceId;
    const requestId = ++mutationRequestId.current;
    mutationBusyRef.current = true;
    setBusyId(actionId);
    try {
      const response = await fetch(
        '/api/workspaces/' + targetWorkspaceId + '/members',
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, role: newRole }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Role update failed.');
      if (!isCurrentMutation(requestId, targetWorkspaceId)) return;
      setMembers((current) =>
        current.map((member) =>
          member.user_id === userId ? { ...member, role: newRole } : member,
        ),
      );
      setMessage('Member role updated.');
    } catch (cause) {
      if (isCurrentMutation(requestId, targetWorkspaceId))
        setError(
          cause instanceof Error ? cause.message : 'Role update failed.',
        );
    } finally {
      if (isCurrentMutation(requestId, targetWorkspaceId)) {
        mutationBusyRef.current = false;
        setBusyId('');
      }
    }
  }

  async function removeMember(userId: string) {
    if (
      busyId ||
      mutationBusyRef.current ||
      !window.confirm('Remove this workspace member?')
    )
      return;
    setError('');
    setMessage('');
    const targetWorkspaceId = workspaceId;
    const requestId = ++mutationRequestId.current;
    mutationBusyRef.current = true;
    setBusyId('remove:' + userId);
    try {
      const response = await fetch(
        '/api/workspaces/' + targetWorkspaceId + '/members',
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Member removal failed.');
      if (!isCurrentMutation(requestId, targetWorkspaceId)) return;
      setMembers((current) =>
        current.filter((member) => member.user_id !== userId),
      );
      setMessage('Member removed.');
    } catch (cause) {
      if (isCurrentMutation(requestId, targetWorkspaceId))
        setError(
          cause instanceof Error ? cause.message : 'Member removal failed.',
        );
    } finally {
      if (isCurrentMutation(requestId, targetWorkspaceId)) {
        mutationBusyRef.current = false;
        setBusyId('');
      }
    }
  }

  async function revoke(id: string) {
    if (
      busyId ||
      mutationBusyRef.current ||
      !window.confirm('Revoke this invitation?')
    )
      return;
    setError('');
    setMessage('');
    const targetWorkspaceId = workspaceId;
    const requestId = ++mutationRequestId.current;
    mutationBusyRef.current = true;
    setBusyId('revoke:' + id);
    try {
      const response = await fetch(
        '/api/workspaces/' + targetWorkspaceId + '/invitations/' + id,
        { method: 'PATCH' },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || 'Invitation revocation failed.');
      if (!isCurrentMutation(requestId, targetWorkspaceId)) return;
      setInvitations((current) =>
        current.filter((invitation) => invitation.id !== id),
      );
      setMessage('Invitation revoked.');
    } catch (cause) {
      if (isCurrentMutation(requestId, targetWorkspaceId))
        setError(
          cause instanceof Error
            ? cause.message
            : 'Invitation revocation failed.',
        );
    } finally {
      if (isCurrentMutation(requestId, targetWorkspaceId)) {
        mutationBusyRef.current = false;
        setBusyId('');
      }
    }
  }

  async function resend(invitation: Invitation) {
    if (busyId || mutationBusyRef.current) return;
    setError('');
    setMessage('');
    const targetWorkspaceId = workspaceId;
    const requestId = ++mutationRequestId.current;
    mutationBusyRef.current = true;
    setBusyId('resend:' + invitation.id);
    try {
      const response = await fetch(
        '/api/workspaces/' +
          targetWorkspaceId +
          '/invitations/' +
          invitation.id +
          '/resend',
        { method: 'POST' },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Resend failed.');
      if (!isCurrentMutation(requestId, targetWorkspaceId)) return;
      setInvitationError('');
      setMessage(
        data.delivery === 'sent'
          ? 'Invitation email resent successfully.'
          : data.delivery === 'failed'
            ? 'Invitation token was updated, but email delivery failed.'
            : 'Invitation token rotated. Email is not configured.',
      );
      setPreview(data.developmentPreviewUrl || '');
      setInvitations((current) =>
        current.map((item) =>
          item.id === invitation.id
            ? { ...item, expires_at: data.expiresAt || item.expires_at }
            : item,
        ),
      );
    } catch (cause) {
      if (isCurrentMutation(requestId, targetWorkspaceId))
        setError(cause instanceof Error ? cause.message : 'Resend failed.');
    } finally {
      if (isCurrentMutation(requestId, targetWorkspaceId)) {
        mutationBusyRef.current = false;
        setBusyId('');
      }
    }
  }

  return (
    <section className="app-page">
      <section className="dashboard" aria-busy={loading || Boolean(busyId)}>
        <h2>Workspace team</h2>
        {workspaceId && (
          <p>
            <Link href={'/app/workspaces/' + workspaceId + '/settings'}>
              Workspace settings →
            </Link>
          </p>
        )}
        <p className="muted">Database policies authorize every action.</p>

        {loading && (
          <p role="status" aria-live="polite">
            Loading team…
          </p>
        )}
        {!loading && loadError && error && (
          <div className="feedback feedback-error" role="alert">
            <div>
              <strong>Team could not be loaded.</strong>
              <p>{error}</p>
            </div>
            <button
              className="secondary"
              type="button"
              onClick={() => void loadTeam()}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !loadError && (
          <>
            <article className="dashboard-card" aria-busy={Boolean(busyId)}>
              <h2>Members</h2>
              {!members.length && (
                <p className="muted">
                  No members are currently listed for this workspace.
                </p>
              )}
              {members.map((member) => (
                <div
                  className="workspace-row"
                  key={member.user_id}
                  aria-busy={
                    busyId === 'role:' + member.user_id ||
                    busyId === 'remove:' + member.user_id
                  }
                >
                  <div>
                    <strong>Member ID: {member.user_id.slice(0, 12)}…</strong>
                    <p className="muted">
                      {member.status}
                      {member.joined_at
                        ? ' · Joined ' +
                          new Date(member.joined_at).toLocaleDateString()
                        : ''}
                    </p>
                  </div>
                  <select
                    aria-label={'Role ' + member.user_id}
                    value={member.role}
                    onChange={(event) =>
                      void updateRole(member.user_id, event.target.value)
                    }
                    disabled={member.role === 'owner' || Boolean(busyId)}
                  >
                    {member.role === 'owner' && (
                      <option value="owner">Owner</option>
                    )}
                    <option value="admin">Admin</option>
                    <option value="manager">Manager</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <button
                    className="secondary"
                    disabled={member.role === 'owner' || Boolean(busyId)}
                    onClick={() => void removeMember(member.user_id)}
                  >
                    {busyId === 'remove:' + member.user_id
                      ? 'Removing…'
                      : 'Remove'}
                  </button>
                </div>
              ))}
            </article>

            <article className="dashboard-card">
              <h2>Invite teammate</h2>
              <form
                className="auth-form"
                onSubmit={invite}
                aria-busy={busyId === 'create'}
              >
                <label htmlFor="team-invite-email">
                  Email
                  <input
                    id="team-invite-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError('');
                      setMessage('');
                    }}
                    required
                    autoComplete="email"
                  />
                </label>
                <label htmlFor="team-invite-role">
                  Role
                  <select
                    id="team-invite-role"
                    value={role}
                    onChange={(event) => {
                      setRole(event.target.value);
                      setError('');
                      setMessage('');
                    }}
                    disabled={Boolean(busyId)}
                  >
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </label>
                <button className="primary" disabled={Boolean(busyId)}>
                  {busyId === 'create' ? 'Sending…' : 'Create invitation'}
                </button>
              </form>
              {preview && (
                <p>
                  Development preview:{' '}
                  <a href={preview}>Open invitation link</a>
                </p>
              )}
            </article>

            <article
              className="dashboard-card"
              aria-busy={
                invitationLoading ||
                busyId.startsWith('resend:') ||
                busyId.startsWith('revoke:')
              }
            >
              <h2>Pending invitations</h2>
              {invitationError && (
                <div className="feedback feedback-error" role="alert">
                  <p>{invitationError}</p>
                  <button
                    className="secondary"
                    type="button"
                    onClick={() => void retryInvitations()}
                    disabled={invitationLoading}
                  >
                    {invitationLoading ? 'Retrying…' : 'Retry invitations'}
                  </button>
                </div>
              )}
              {!invitationError && !invitations.length && (
                <p className="muted">There are no pending invitations.</p>
              )}
              {invitations.map((invitation) => (
                <div
                  className="workspace-row"
                  key={invitation.id}
                  aria-busy={
                    busyId === 'resend:' + invitation.id ||
                    busyId === 'revoke:' + invitation.id
                  }
                >
                  <div>
                    <strong>{invitation.invited_email}</strong>
                    <p className="muted">
                      Role: {invitation.role} · Expires{' '}
                      {new Date(invitation.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                  <button
                    className="secondary"
                    disabled={Boolean(busyId)}
                    onClick={() => void resend(invitation)}
                  >
                    {busyId === 'resend:' + invitation.id
                      ? 'Sending…'
                      : 'Resend'}
                  </button>
                  <button
                    className="secondary"
                    disabled={Boolean(busyId)}
                    onClick={() => void revoke(invitation.id)}
                  >
                    {busyId === 'revoke:' + invitation.id
                      ? 'Revoking…'
                      : 'Revoke'}
                  </button>
                </div>
              ))}
            </article>
          </>
        )}
        {message && (
          <p role="status" className="feedback feedback-success">
            {message}
          </p>
        )}
        {error && !loading && !loadError && (
          <p role="alert" className="feedback feedback-error">
            {error}
          </p>
        )}
      </section>
    </section>
  );
}

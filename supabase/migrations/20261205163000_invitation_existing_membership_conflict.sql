-- Phase 04 / #35: existing memberships must never be implicitly changed by invitations.
-- Preserve the invoker wrapper, existing function ownership/grants, and expiry/token checks.

create or replace function private.accept_workspace_invitation_impl(invitation_token text)
returns uuid language plpgsql security definer set search_path=''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_email text;
  v_workspace_id uuid;
  v_role text;
  v_status text;
  v_expires timestamptz;
  v_invited_email text;
  v_token_hash text;
begin
  if v_user_id is null or invitation_token is null
    or length(invitation_token) < 32 or length(invitation_token) > 512 then
    raise exception 'invalid invitation acceptance request' using errcode='22023';
  end if;
  select lower(u.email) into v_email from auth.users u where u.id=v_user_id;
  if v_email is null then raise exception 'authenticated email is required' using errcode='42501'; end if;

  v_token_hash := encode(extensions.digest(convert_to(invitation_token,'UTF8'),'sha256'),'hex');
  select i.workspace_id,i.role,i.status,i.expires_at,i.invited_email
    into v_workspace_id,v_role,v_status,v_expires,v_invited_email
    from public.invitations i where i.token_hash=v_token_hash for update;

  if not found then raise exception 'invitation not found' using errcode='P0002'; end if;
  if v_status <> 'pending' then raise exception 'invitation is no longer pending' using errcode='22023'; end if;
  if v_invited_email <> v_email then
    raise exception 'invitation email does not match authenticated user' using errcode='42501';
  end if;

  -- Returning NULL commits the expired transition and audit trigger; do not raise here.
  if v_expires <= now() then
    update public.invitations set status='expired' where token_hash=v_token_hash;
    return null;
  end if;

  insert into public.workspace_members(workspace_id,user_id,role,status,joined_at)
  values(v_workspace_id,v_user_id,v_role,'active',now())
  on conflict on constraint workspace_members_unique do nothing;
  -- The unique constraint also handles concurrent membership creation safely.
  -- A pending, active, suspended or revoked membership requires explicit resolution.
  if not found then
    raise exception 'workspace membership already exists' using errcode='PT409';
  end if;
  update public.invitations set status='accepted',accepted_at=now() where token_hash=v_token_hash;
  return v_workspace_id;
end;
$$;

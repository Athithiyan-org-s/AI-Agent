-- Durable avatar lifecycle. Storage bytes are never modified through SQL.
-- A path is reserved before upload and cannot be reused after retirement.
create table private.profile_avatar_lifecycle (
  path text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  state text not null check (state in ('staged','active','retired','cleaned')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now()+interval '15 minutes',
  retry_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts>=0),
  check (split_part(path,'/',1)=user_id::text and
    path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.](png|jpg|webp)$')
);
alter table private.profile_avatar_lifecycle enable row level security;
alter table private.profile_avatar_lifecycle force row level security;
revoke all on private.profile_avatar_lifecycle from public,anon,authenticated,service_role;
create index profile_avatar_lifecycle_user_idx
  on private.profile_avatar_lifecycle(user_id,state);
create index profile_avatar_lifecycle_retry_idx
  on private.profile_avatar_lifecycle(retry_at,path) where state='retired';
create index profile_avatar_lifecycle_expiry_idx
  on private.profile_avatar_lifecycle(expires_at,path) where state='staged';

create function private.avatar_path_owned(p_user uuid,p_path text)
returns boolean language sql immutable set search_path='' as $$
  select coalesce(split_part(p_path,'/',1)=p_user::text and
    p_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}[.](png|jpg|webp)$',false)
$$;
revoke all on function private.avatar_path_owned(uuid,text) from public,anon,authenticated,service_role;

-- Serialize reservations per profile to bound unfinished work. Neither this
-- function nor retirement accepts a user id supplied by the caller.
create function private.reserve_profile_avatar_impl(p_path text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null or not private.avatar_path_owned(v_user,p_path) then
    return false;
  end if;
  perform 1 from public.profiles where user_id=v_user for update;
  if not found then return false; end if;
  if (select count(*) from private.profile_avatar_lifecycle
      where user_id=v_user and state in ('staged','retired'))>=32 then
    return false;
  end if;
  if exists(select 1 from storage.objects where bucket_id='profile-avatars' and name=p_path)
     or exists(select 1 from public.profiles where user_id=v_user and avatar_path=p_path) then
    return false;
  end if;
  insert into private.profile_avatar_lifecycle(path,user_id,state)
    values(p_path,v_user,'staged') on conflict(path) do nothing;
  return found;
end
$$;

create function private.retire_profile_avatar_impl(p_path text)
returns boolean language plpgsql security definer set search_path='' as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null or not private.avatar_path_owned(v_user,p_path) then
    return false;
  end if;
  update private.profile_avatar_lifecycle
    set state='retired',retry_at=clock_timestamp()
    where path=p_path and user_id=v_user and state='staged';
  return exists(select 1 from private.profile_avatar_lifecycle
    where path=p_path and user_id=v_user and state in ('retired','cleaned'));
end
$$;

-- The profile row update and lifecycle transition share a transaction.
-- Competing expiration/retirement and publication lock the same lifecycle
-- row: exactly one transition can win. Old valid paths are durably queued,
-- including previously published legacy avatars. No untracked object sweep.
create function private.guard_profile_avatar_lifecycle()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.avatar_path is not distinct from old.avatar_path then return new; end if;
  if (select auth.uid()) is distinct from old.user_id or
     new.user_id is distinct from old.user_id then
    raise exception 'avatar identity mismatch' using errcode='42501';
  end if;
  if new.avatar_path is not null then
    if not private.avatar_path_owned(old.user_id,new.avatar_path) or not exists(
      select 1 from storage.objects o where o.bucket_id='profile-avatars'
        and o.name=new.avatar_path and o.owner_id=old.user_id::text
    ) then
      raise exception 'avatar upload not available' using errcode='42501';
    end if;
    update private.profile_avatar_lifecycle set state='active'
      where path=new.avatar_path and user_id=old.user_id
        and state='staged' and expires_at>clock_timestamp();
    if not found then
      raise exception 'avatar reservation expired or unavailable' using errcode='42501';
    end if;
  end if;
  if old.avatar_path is not null and private.avatar_path_owned(old.user_id,old.avatar_path) then
    insert into private.profile_avatar_lifecycle(path,user_id,state)
      values(old.avatar_path,old.user_id,'retired')
      on conflict(path) do update set state='retired',retry_at=clock_timestamp()
      where profile_avatar_lifecycle.user_id=old.user_id
        and profile_avatar_lifecycle.state='active';
  end if;
  return new;
end
$$;
create trigger profile_avatar_lifecycle_guard
  before update of avatar_path on public.profiles
  for each row execute function private.guard_profile_avatar_lifecycle();
revoke all on function private.guard_profile_avatar_lifecycle() from public,anon,authenticated,service_role;

-- Storage RLS allows immutable reserved uploads and only detached deletes.
-- A user cannot reuse a retired path or delete a current avatar directly.
create function private.avatar_upload_allowed(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from private.profile_avatar_lifecycle
    where path=p_path and user_id=(select auth.uid())
      and state='staged' and expires_at>now())
$$;
create function private.avatar_delete_allowed(p_path text)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from private.profile_avatar_lifecycle
    where path=p_path and user_id=(select auth.uid()) and state in ('retired','cleaned'))
    and not exists(select 1 from public.profiles
      where user_id=(select auth.uid()) and avatar_path=p_path)
$$;
drop policy profile_avatars_insert_own on storage.objects;
drop policy profile_avatars_update_own on storage.objects;
drop policy profile_avatars_delete_own on storage.objects;
create policy profile_avatars_insert_reserved on storage.objects for insert to authenticated
  with check(bucket_id='profile-avatars' and owner_id=(select auth.uid())::text
    and (select private.avatar_upload_allowed(name)));
create policy profile_avatars_delete_retired on storage.objects for delete to authenticated
  using(bucket_id='profile-avatars' and (select private.avatar_delete_allowed(name)));

-- Bounded worker claim with persistent retry backoff. Retired paths never
-- become active again; repeated removal after an uncertain response is safe.
-- Include expired reservations to recover a crash before/after upload.
create function private.claim_profile_avatar_cleanup_impl()
returns text[] language plpgsql security definer set search_path='' as $$
declare
  v_paths text[];
begin
  with candidates as (
    select l.path from private.profile_avatar_lifecycle l
      where ((l.state='retired' and l.retry_at<=clock_timestamp())
          or (l.state='staged' and l.expires_at<=clock_timestamp()))
        and not exists(select 1 from public.profiles p
          where p.user_id=l.user_id and p.avatar_path=l.path)
      order by case when l.state='staged' then l.expires_at else l.retry_at end,l.path
      limit 20 for update of l skip locked
  ), claimed as (
    update private.profile_avatar_lifecycle l
      set state='retired',attempts=least(l.attempts+1,1000000),
        retry_at=clock_timestamp()+make_interval(mins=>least(60,1+l.attempts))
      from candidates c where l.path=c.path
      returning l.path
  )
  select coalesce(array_agg(path),array[]::text[]) into v_paths from claimed;
  return v_paths;
end
$$;

-- Acknowledge only after Storage metadata confirms absence. Tombstones
-- prevent reuse even after a crash between Storage removal and acknowledgement.
create function private.finish_profile_avatar_cleanup_impl(p_path text,p_owner_only boolean)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if p_owner_only and ((select auth.uid()) is null or
      not private.avatar_path_owned((select auth.uid()),p_path)) then
    return false;
  end if;
  update private.profile_avatar_lifecycle l set state='cleaned'
    where l.path=p_path and l.state in ('retired','cleaned')
      and (not p_owner_only or l.user_id=(select auth.uid()))
      and not exists(select 1 from public.profiles p
        where p.user_id=l.user_id and p.avatar_path=l.path)
      and not exists(select 1 from storage.objects o
        where o.bucket_id='profile-avatars' and o.name=l.path);
  return found;
end
$$;
-- Separate owner/service entry points: never grant the generic implementation
-- with an owner_only argument to an authenticated client.
create function private.finish_own_profile_avatar_cleanup_impl(p_path text)
returns boolean language sql security definer set search_path='' as $$
  select private.finish_profile_avatar_cleanup_impl(p_path,true)
$$;
create function private.finish_profile_avatar_cleanup_job_impl(p_path text)
returns boolean language sql security definer set search_path='' as $$
  select private.finish_profile_avatar_cleanup_impl(p_path,false)
$$;
revoke all on function private.finish_profile_avatar_cleanup_impl(text,boolean) from public,anon,authenticated,service_role;

-- Only SECURITY INVOKER wrappers are exposed through the public Data API.
create function public.reserve_profile_avatar(p_path text)
returns boolean language sql security invoker set search_path='' as $$
  select private.reserve_profile_avatar_impl(p_path)
$$;
create function public.retire_profile_avatar(p_path text)
returns boolean language sql security invoker set search_path='' as $$
  select private.retire_profile_avatar_impl(p_path)
$$;
create function public.finish_own_profile_avatar_cleanup(p_path text)
returns boolean language sql security invoker set search_path='' as $$
  select private.finish_own_profile_avatar_cleanup_impl(p_path)
$$;
create function public.claim_profile_avatar_cleanup()
returns text[] language sql security invoker set search_path='' as $$
  select private.claim_profile_avatar_cleanup_impl()
$$;
create function public.finish_profile_avatar_cleanup_job(p_path text)
returns boolean language sql security invoker set search_path='' as $$
  select private.finish_profile_avatar_cleanup_job_impl(p_path)
$$;

revoke all on function private.reserve_profile_avatar_impl(text),
  private.retire_profile_avatar_impl(text),
  private.avatar_upload_allowed(text),private.avatar_delete_allowed(text),
  private.finish_own_profile_avatar_cleanup_impl(text),
  public.reserve_profile_avatar(text),public.retire_profile_avatar(text),
  public.finish_own_profile_avatar_cleanup(text)
  from public,anon,authenticated,service_role;
grant execute on function private.reserve_profile_avatar_impl(text),
  private.retire_profile_avatar_impl(text),
  private.avatar_upload_allowed(text),private.avatar_delete_allowed(text),
  private.finish_own_profile_avatar_cleanup_impl(text),
  public.reserve_profile_avatar(text),public.retire_profile_avatar(text),
  public.finish_own_profile_avatar_cleanup(text) to authenticated;
revoke all on function private.claim_profile_avatar_cleanup_impl(),
  private.finish_profile_avatar_cleanup_job_impl(text),
  public.claim_profile_avatar_cleanup(),public.finish_profile_avatar_cleanup_job(text)
  from public,anon,authenticated,service_role;
grant usage on schema private to service_role;
grant execute on function private.claim_profile_avatar_cleanup_impl(),
  private.finish_profile_avatar_cleanup_job_impl(text),
  public.claim_profile_avatar_cleanup(),public.finish_profile_avatar_cleanup_job(text)
  to service_role;

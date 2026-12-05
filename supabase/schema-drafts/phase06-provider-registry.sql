-- Phase 06 draft: generated into a migration by the Supabase CLI in disposable CI.
-- No provider account, credential, customer record, or live inference is seeded.

create table public.ai_catalog_snapshots (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null check (provider_id = 'openrouter'),
  discovered_at timestamptz not null,
  stored_at timestamptz not null default now(),
  unique (provider_id, discovered_at)
);

create table public.ai_model_registry (
  snapshot_id uuid not null references public.ai_catalog_snapshots(id) on delete cascade,
  model_id text not null check (length(model_id) <= 200 and model_id ~ '^[a-zA-Z0-9._-]+/[a-zA-Z0-9._:-]+$'),
  display_name text not null check (length(trim(display_name)) between 1 and 200),
  input_modalities text[] not null,
  output_modalities text[] not null,
  context_window integer check (context_window > 0),
  catalog_access_class text not null check (catalog_access_class in ('paid', 'unknown')),
  zero_price_candidate boolean not null,
  evidence_url text not null check (evidence_url = 'https://openrouter.ai/api/v1/models'),
  primary key (snapshot_id, model_id),
  check (cardinality(input_modalities) <= 32 and input_modalities <@ array['text','image','audio','video','file','embeddings','rerank','speech','transcription','decisions']::text[]),
  check (cardinality(output_modalities) <= 32 and output_modalities <@ array['text','image','audio','video','file','embeddings','rerank','speech','transcription','decisions']::text[]),
  check (not zero_price_candidate or (
    catalog_access_class = 'unknown' and right(model_id, 5) = ':free'
    and 'text' = any(input_modalities) and 'text' = any(output_modalities)
  ))
);

-- Account metadata only. An unknown setting never counts as safe. The quota is
-- an application-side account-wide request safety cap, not a provider guarantee.
create table public.ai_free_accounts (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null check (provider_id = 'openrouter'),
  enabled boolean not null default false,
  free_only_confirmed boolean not null default false,
  no_payment_required boolean not null default false,
  paid_overage_disabled boolean not null default false,
  auto_topup_disabled boolean not null default false,
  verified_at timestamptz,
  expires_at timestamptz,
  quota_start timestamptz,
  quota_end timestamptz,
  quota_limit integer check (quota_limit between 1 and 1000000),
  quota_used integer not null default 0 check (quota_used >= 0),
  check (quota_limit is null or quota_used <= quota_limit),
  check (expires_at is null or expires_at > verified_at),
  check (quota_end is null or (quota_end > quota_start and quota_end <= quota_start + interval '24 hours'))
);

create table public.ai_model_free_evidence (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.ai_free_accounts(id) on delete cascade,
  model_id text not null check (length(model_id) <= 200 and model_id ~ '^[a-zA-Z0-9._-]+/[a-zA-Z0-9._:-]+$'),
  access_class text not null check (access_class in ('permanent_free','limited_free','trial','local','paid','unknown')),
  enabled boolean not null default false,
  callable_verified boolean not null default false,
  pricing_zero boolean not null default false,
  terms_approved boolean not null default false,
  data_policy_approved boolean not null default false,
  endpoint text not null check (endpoint = 'https://openrouter.ai/api/v1/chat/completions'),
  evidence_url text not null check (evidence_url like 'https://openrouter.ai/%' and length(evidence_url) <= 1000),
  verified_at timestamptz not null,
  expires_at timestamptz not null check (expires_at > verified_at),
  unique (account_id, model_id)
);

create table public.ai_free_quota_reservations (
  request_id uuid primary key,
  account_id uuid not null references public.ai_free_accounts(id),
  evidence_id uuid not null references public.ai_model_free_evidence(id),
  snapshot_id uuid not null references public.ai_catalog_snapshots(id),
  model_id text not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  window_end timestamptz not null,
  reserved_at timestamptz not null default now(),
  foreign key (snapshot_id, model_id) references public.ai_model_registry(snapshot_id, model_id),
  check (window_end > window_start)
);
create index ai_free_reservations_account_idx on public.ai_free_quota_reservations(account_id, reserved_at);
create index ai_free_reservations_workspace_idx on public.ai_free_quota_reservations(workspace_id, reserved_at);

-- No authenticated or anonymous direct access, even to metadata. The existing
-- authenticated live-discovery route stays separate until persistence is wired.
alter table public.ai_catalog_snapshots enable row level security;
alter table public.ai_catalog_snapshots force row level security;
alter table public.ai_model_registry enable row level security;
alter table public.ai_model_registry force row level security;
alter table public.ai_free_accounts enable row level security;
alter table public.ai_free_accounts force row level security;
alter table public.ai_model_free_evidence enable row level security;
alter table public.ai_model_free_evidence force row level security;
alter table public.ai_free_quota_reservations enable row level security;
alter table public.ai_free_quota_reservations force row level security;
revoke all on public.ai_catalog_snapshots, public.ai_model_registry, public.ai_free_accounts,
  public.ai_model_free_evidence, public.ai_free_quota_reservations from public, anon, authenticated, service_role;
grant select, insert on public.ai_catalog_snapshots, public.ai_model_registry to service_role;
grant select, insert, update on public.ai_free_accounts, public.ai_model_free_evidence to service_role;
grant select, insert on public.ai_free_quota_reservations to service_role;

-- One atomic snapshot. No partial publication, duplicate IDs, inferred grants,
-- credentials, or prompt data. Only trusted backend callers can persist it.
create function public.store_ai_catalog_snapshot(p_catalog jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_snapshot uuid;
  v_discovered timestamptz;
  v_count integer;
  v_candidates integer;
begin
  if jsonb_typeof(p_catalog->'models') is distinct from 'array'
    or p_catalog->'verifiedHostedFree' is distinct from '0'::jsonb then
    raise exception 'invalid catalog' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_catalog->'models');
  v_discovered := (p_catalog->>'discoveredAt')::timestamptz;
  if v_count > 2000 or (p_catalog->>'totalDiscovered')::integer is distinct from v_count
    or v_discovered is null or v_discovered > now() + interval '1 minute'
    or v_discovered < now() - interval '15 minutes' then
    raise exception 'invalid catalog bounds' using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_catalog->'models') m
    where m->>'providerId' is distinct from 'openrouter'
      or m->'freeEligible' is distinct from 'false'::jsonb
      or m->>'verificationStatus' is distinct from 'unknown'
      or m->>'commercialUse' is distinct from 'unknown'
      or m->>'paymentMethodRequired' is distinct from 'unknown'
      or (m->>'discoveredAt')::timestamptz is distinct from v_discovered
      or jsonb_typeof(m->'catalogZeroPriceCandidate') is distinct from 'boolean'
      or jsonb_typeof(m->'inputModalities') is distinct from 'array'
      or jsonb_typeof(m->'outputModalities') is distinct from 'array'
  ) then
    raise exception 'invalid catalog model' using errcode = '22023';
  end if;
  select count(*)::integer into v_candidates
  from jsonb_array_elements(p_catalog->'models') m
  where m->'catalogZeroPriceCandidate' = 'true'::jsonb;
  if (p_catalog->>'zeroPriceCandidates')::integer is distinct from v_candidates then
    raise exception 'invalid candidate count' using errcode = '22023';
  end if;
  insert into public.ai_catalog_snapshots(provider_id, discovered_at)
  values ('openrouter', v_discovered) returning id into v_snapshot;
  insert into public.ai_model_registry(
    snapshot_id, model_id, display_name, input_modalities, output_modalities,
    context_window, catalog_access_class, zero_price_candidate, evidence_url
  )
  select v_snapshot, m->>'providerModelId', m->>'displayName',
    array(select jsonb_array_elements_text(m->'inputModalities')),
    array(select jsonb_array_elements_text(m->'outputModalities')),
    (m->>'contextWindow')::integer, m->>'accessClass',
    (m->>'catalogZeroPriceCandidate')::boolean, m->>'evidenceUrl'
  from jsonb_array_elements(p_catalog->'models') m;
  return v_snapshot;
end;
$$;
revoke all on function public.store_ai_catalog_snapshot(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.store_ai_catalog_snapshot(jsonb) to service_role;

-- A reservation is NOT permission to execute inference. The application
-- still denies all inference. Lock a single account row to serialize requests;
-- a repeated idempotency key never authorizes a second upstream operation.
create function public.reserve_ai_free_request(
  p_request_id uuid, p_account_id uuid, p_model_id text,
  p_workspace_id uuid, p_user_id uuid
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_account public.ai_free_accounts%rowtype;
  v_existing public.ai_free_quota_reservations%rowtype;
  v_evidence uuid;
  v_snapshot uuid;
  v_inserted uuid;
begin
  if p_request_id is null or p_account_id is null or p_workspace_id is null
    or p_user_id is null or p_model_id is null then
    return 'INVALID_REQUEST';
  end if;
  if not exists (
    select 1 from public.workspace_members
    where workspace_id = p_workspace_id and user_id = p_user_id
      and status = 'active' and role in ('owner','admin','manager','member')
  ) then
    return 'FORBIDDEN';
  end if;
  select * into v_account from public.ai_free_accounts
  where id = p_account_id for update;
  if not found then return 'FREE_PROVIDER_NOT_VERIFIED'; end if;

  select * into v_existing from public.ai_free_quota_reservations
  where request_id = p_request_id;
  if found then
    if v_existing.account_id = p_account_id and v_existing.model_id = p_model_id
      and v_existing.workspace_id = p_workspace_id and v_existing.user_id = p_user_id then
      return 'ALREADY_RESERVED';
    end if;
    return 'IDEMPOTENCY_CONFLICT';
  end if;

  if not v_account.enabled or not v_account.free_only_confirmed
    or not v_account.no_payment_required or not v_account.paid_overage_disabled
    or not v_account.auto_topup_disabled or v_account.verified_at is null
    or v_account.verified_at > now() or v_account.verified_at < now() - interval '24 hours'
    or v_account.expires_at is null or v_account.expires_at <= now() then
    return 'FREE_PROVIDER_NOT_VERIFIED';
  end if;

  select id into v_snapshot from public.ai_catalog_snapshots
  where provider_id = v_account.provider_id order by discovered_at desc limit 1;
  if not exists (
    select 1 from public.ai_model_registry m
    join public.ai_catalog_snapshots s on s.id = m.snapshot_id
    where m.snapshot_id = v_snapshot and m.model_id = p_model_id
      and m.zero_price_candidate and s.discovered_at <= now()
      and s.discovered_at >= now() - interval '15 minutes'
  ) then
    return 'FREE_PROVIDER_NOT_VERIFIED';
  end if;

  select id into v_evidence from public.ai_model_free_evidence
  where account_id = p_account_id and model_id = p_model_id and enabled
    and callable_verified and pricing_zero and terms_approved and data_policy_approved
    and access_class in ('permanent_free','limited_free')
    and verified_at <= now() and verified_at >= now() - interval '24 hours'
    and expires_at > now() for share;
  if not found then return 'FREE_PROVIDER_NOT_VERIFIED'; end if;

  if v_account.quota_start is null or v_account.quota_start > now()
    or v_account.quota_end is null or v_account.quota_end <= now()
    or v_account.quota_limit is null or v_account.quota_used >= v_account.quota_limit then
    return 'FREE_CAPACITY_EXHAUSTED';
  end if;

  insert into public.ai_free_quota_reservations(
    request_id, account_id, evidence_id, snapshot_id, model_id,
    workspace_id, user_id, window_start, window_end
  ) values (
    p_request_id, p_account_id, v_evidence, v_snapshot, p_model_id,
    p_workspace_id, p_user_id, v_account.quota_start, v_account.quota_end
  ) on conflict (request_id) do nothing returning request_id into v_inserted;
  if v_inserted is null then return 'IDEMPOTENCY_CONFLICT'; end if;
  update public.ai_free_accounts set quota_used = quota_used + 1 where id = p_account_id;
  return 'RESERVED';
end;
$$;
revoke all on function public.reserve_ai_free_request(uuid,uuid,text,uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.reserve_ai_free_request(uuid,uuid,text,uuid,uuid) to service_role;

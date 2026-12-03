-- Phase 06: tenant-scoped agent definitions and durable execution records.
-- Runtime workers write lifecycle events using the service role; browser clients never
-- receive service-role credentials. Authenticated users may only cancel their own runs.

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  name text not null check (length(btrim(name)) between 1 and 80),
  instructions text not null check (length(btrim(instructions)) between 1 and 12000),
  provider_id text not null check (length(btrim(provider_id)) between 1 and 80),
  model_id text not null check (length(btrim(model_id)) between 1 and 160),
  tool_allowlist text[] not null default '{}',
  autonomy_level text not null default 'supervised'
    check (autonomy_level in ('supervised', 'assisted', 'autonomous')),
  max_steps integer not null default 8 check (max_steps between 1 and 25),
  timeout_ms integer not null default 60000 check (timeout_ms between 1000 and 300000),
  max_output_tokens integer not null default 2048 check (max_output_tokens between 1 and 8192),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agents_id_workspace_unique unique (id, workspace_id),
  constraint agents_tool_allowlist_bounded check (cardinality(tool_allowlist) <= 50)
);

create index agents_workspace_created_idx on public.agents(workspace_id, created_at desc);
create index agents_created_by_idx on public.agents(created_by);

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  agent_id uuid not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  idempotency_key text not null check (length(idempotency_key) between 1 and 128),
  input text not null check (length(btrim(input)) between 1 and 32000),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled')),
  output text,
  error_code text,
  correlation_id uuid not null default gen_random_uuid(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_runs_id_workspace_unique unique (id, workspace_id),
  constraint agent_runs_id_workspace_correlation_unique unique (id, workspace_id, correlation_id),
  constraint agent_runs_agent_workspace_fk
    foreign key (agent_id, workspace_id) references public.agents(id, workspace_id) on delete cascade,
  constraint agent_runs_idempotency_unique unique (workspace_id, created_by, idempotency_key),
  constraint agent_runs_finished_state check (
    (status in ('completed', 'failed', 'cancelled') and finished_at is not null)
    or (status not in ('completed', 'failed', 'cancelled'))
  )
);

create index agent_runs_workspace_created_idx on public.agent_runs(workspace_id, created_at desc);
create index agent_runs_agent_created_idx on public.agent_runs(agent_id, created_at desc);
create index agent_runs_worker_queue_idx on public.agent_runs(created_at)
  where status = 'queued';
create index agent_runs_correlation_idx on public.agent_runs(correlation_id);

create table public.agent_run_events (
  id bigint generated always as identity primary key,
  run_id uuid not null,
  workspace_id uuid not null,
  sequence bigint not null check (sequence > 0),
  correlation_id uuid not null,
  event_type text not null check (event_type in (
    'run.started', 'run.progress', 'run.output.delta', 'run.output.completed',
    'run.waiting_approval', 'run.failed', 'run.cancelled'
  )),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint agent_run_events_sequence_unique unique (run_id, sequence),
  constraint agent_run_events_run_workspace_fk
    foreign key (run_id, workspace_id, correlation_id)
    references public.agent_runs(id, workspace_id, correlation_id) on delete cascade,
  constraint agent_run_events_payload_bounded check (octet_length(payload::text) <= 65536)
);

create index agent_run_events_workspace_run_idx
  on public.agent_run_events(workspace_id, run_id, sequence);

create trigger agents_updated_at
  before update on public.agents
  for each row execute function private.set_updated_at();

create trigger agent_runs_updated_at
  before update on public.agent_runs
  for each row execute function private.set_updated_at();

create or replace function private.set_agent_run_cancelled_at()
returns trigger language plpgsql security definer set search_path=''
as $
begin
  if new.status = 'cancelled' and old.status <> 'cancelled'
    and (select auth.uid()) is not null then
    new.finished_at := now();
  end if;
  return new;
end;
$;
revoke all on function private.set_agent_run_cancelled_at() from public, anon, authenticated;

create trigger agent_runs_cancelled_at
  before update of status on public.agent_runs
  for each row execute function private.set_agent_run_cancelled_at();

create or replace function private.guard_agent_run_status_transition()
returns trigger language plpgsql security definer set search_path=''
as $
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'queued' and new.status in ('running', 'cancelled'))
    or (old.status = 'running' and new.status in ('waiting_approval', 'completed', 'failed', 'cancelled'))
    or (old.status = 'waiting_approval' and new.status in ('running', 'failed', 'cancelled'))
  ) then
    raise exception 'invalid agent run status transition: % -> %', old.status, new.status
      using errcode = '23514';
  end if;

  if new.status = 'running' and new.started_at is null then
    new.started_at := now();
  end if;
  if new.status in ('completed', 'failed', 'cancelled') and new.finished_at is null then
    new.finished_at := now();
  end if;
  return new;
end;
$;
revoke all on function private.guard_agent_run_status_transition() from public, anon, authenticated;

create trigger agent_runs_status_transition
  before update of status on public.agent_runs
  for each row execute function private.guard_agent_run_status_transition();



alter table public.agents enable row level security;
alter table public.agents force row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_runs force row level security;
alter table public.agent_run_events enable row level security;
alter table public.agent_run_events force row level security;

grant select, delete on public.agents to authenticated;
grant insert (
  workspace_id, created_by, name, instructions, provider_id, model_id,
  tool_allowlist, autonomy_level, max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant update (
  name, instructions, provider_id, model_id, tool_allowlist, autonomy_level,
  max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant select on public.agent_runs to authenticated;
grant insert (
  workspace_id, agent_id, created_by, idempotency_key, input, correlation_id
) on public.agent_runs to authenticated;
grant update (status) on public.agent_runs to authenticated;
grant select on public.agent_run_events to authenticated;

grant all on public.agents, public.agent_runs, public.agent_run_events to service_role;
grant usage, select on sequence public.agent_run_events_id_seq to service_role;

create policy agents_select_workspace_member
  on public.agents for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agents_insert_workspace_member
  on public.agents for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy agents_update_owner_or_manager
  on public.agents for update to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  )
  with check (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agents_delete_owner_or_manager
  on public.agents for delete to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agent_runs_select_workspace_member
  on public.agent_runs for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agent_runs_insert_creator
  on public.agent_runs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'queued'
    and output is null
    and error_code is null
    and started_at is null
    and finished_at is null
    and (select private.is_workspace_member(workspace_id))
    and exists (
      select 1 from public.agents a
      where a.id = agent_runs.agent_id and a.workspace_id = agent_runs.workspace_id
    )
  );

-- Authenticated users may cancel their own non-terminal runs, but cannot promote
-- queued work to running/completed or modify output, ownership, or execution metadata.
create policy agent_runs_cancel_own
  on public.agent_runs for update to authenticated
  using (
    created_by = (select auth.uid())
    and status in ('queued', 'running', 'waiting_approval')
    and (select private.is_workspace_member(workspace_id))
  )
  with check (
    created_by = (select auth.uid())
    and status = 'cancelled'
    and (select private.is_workspace_member(workspace_id))
  );

create policy agent_run_events_select_workspace_member
  on public.agent_run_events for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

comment on table public.agents is
  'Workspace-scoped agent definitions. Provider credentials are never stored in this table.';
comment on table public.agent_runs is
  'Durable agent execution records; worker lifecycle writes use the server-side service role.';
comment on table public.agent_run_events is
  'Append-only ordered runtime events; authenticated clients have read-only access.';
),
  input text not null check (length(btrim(input)) between 1 and 32000),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled')),
  output text,
  error_code text,
  correlation_id uuid not null default gen_random_uuid(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_runs_id_workspace_unique unique (id, workspace_id),
  constraint agent_runs_agent_workspace_fk
    foreign key (agent_id, workspace_id) references public.agents(id, workspace_id) on delete cascade,
  constraint agent_runs_idempotency_unique unique (workspace_id, created_by, idempotency_key),
  constraint agent_runs_finished_state check (
    (status in ('completed', 'failed', 'cancelled') and finished_at is not null)
    or (status not in ('completed', 'failed', 'cancelled'))
  )
);

create index agent_runs_workspace_created_idx on public.agent_runs(workspace_id, created_at desc);
create index agent_runs_agent_created_idx on public.agent_runs(agent_id, created_at desc);
create index agent_runs_worker_queue_idx on public.agent_runs(created_at)
  where status = 'queued';
create index agent_runs_correlation_idx on public.agent_runs(correlation_id);

create table public.agent_run_events (
  id bigint generated always as identity primary key,
  run_id uuid not null,
  workspace_id uuid not null,
  sequence bigint not null check (sequence > 0),
  correlation_id uuid not null,
  event_type text not null check (event_type in (
    'run.started', 'run.progress', 'run.output.delta', 'run.output.completed',
    'run.waiting_approval', 'run.failed', 'run.cancelled'
  )),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint agent_run_events_sequence_unique unique (run_id, sequence),
  constraint agent_run_events_run_workspace_fk
    foreign key (run_id, workspace_id) references public.agent_runs(id, workspace_id) on delete cascade
);

create index agent_run_events_workspace_run_idx
  on public.agent_run_events(workspace_id, run_id, sequence);

create trigger agents_updated_at
  before update on public.agents
  for each row execute function private.set_updated_at();

create trigger agent_runs_updated_at
  before update on public.agent_runs
  for each row execute function private.set_updated_at();

alter table public.agents enable row level security;
alter table public.agents force row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_runs force row level security;
alter table public.agent_run_events enable row level security;
alter table public.agent_run_events force row level security;

grant select, delete on public.agents to authenticated;
grant insert (
  workspace_id, created_by, name, instructions, provider_id, model_id,
  tool_allowlist, autonomy_level, max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant update (
  name, instructions, provider_id, model_id, tool_allowlist, autonomy_level,
  max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant select on public.agent_runs to authenticated;
grant insert (
  workspace_id, agent_id, created_by, idempotency_key, input, correlation_id
) on public.agent_runs to authenticated;
grant update (status, finished_at) on public.agent_runs to authenticated;
grant select on public.agent_run_events to authenticated;

grant all on public.agents, public.agent_runs, public.agent_run_events to service_role;
grant usage, select on sequence public.agent_run_events_id_seq to service_role;

create policy agents_select_workspace_member
  on public.agents for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agents_insert_workspace_member
  on public.agents for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy agents_update_owner_or_manager
  on public.agents for update to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  )
  with check (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agents_delete_owner_or_manager
  on public.agents for delete to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agent_runs_select_workspace_member
  on public.agent_runs for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agent_runs_insert_creator
  on public.agent_runs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'queued'
    and output is null
    and error_code is null
    and started_at is null
    and finished_at is null
    and (select private.is_workspace_member(workspace_id))
    and exists (
      select 1 from public.agents a
      where a.id = agent_runs.agent_id and a.workspace_id = agent_runs.workspace_id
    )
  );

-- Authenticated users may cancel their own non-terminal runs, but cannot promote
-- queued work to running/completed or modify output, ownership, or execution metadata.
create policy agent_runs_cancel_own
  on public.agent_runs for update to authenticated
  using (
    created_by = (select auth.uid())
    and status in ('queued', 'running', 'waiting_approval')
    and (select private.is_workspace_member(workspace_id))
  )
  with check (
    created_by = (select auth.uid())
    and status = 'cancelled'
    and (select private.is_workspace_member(workspace_id))
  );

create policy agent_run_events_select_workspace_member
  on public.agent_run_events for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

comment on table public.agents is
  'Workspace-scoped agent definitions. Provider credentials are never stored in this table.';
comment on table public.agent_runs is
  'Durable agent execution records; worker lifecycle writes use the server-side service role.';
comment on table public.agent_run_events is
  'Append-only ordered runtime events; authenticated clients have read-only access.';
),
  input text not null check (length(btrim(input)) between 1 and 32000),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled')),
  output text,
  error_code text,
  correlation_id uuid not null default gen_random_uuid(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_runs_id_workspace_unique unique (id, workspace_id),
  constraint agent_runs_id_workspace_correlation_unique unique (id, workspace_id, correlation_id),
  constraint agent_runs_agent_workspace_fk
    foreign key (agent_id, workspace_id) references public.agents(id, workspace_id) on delete cascade,
  constraint agent_runs_idempotency_unique unique (workspace_id, created_by, idempotency_key),
  constraint agent_runs_finished_state check (
    (status in ('completed', 'failed', 'cancelled') and finished_at is not null)
    or (status not in ('completed', 'failed', 'cancelled'))
  )
);

create index agent_runs_workspace_created_idx on public.agent_runs(workspace_id, created_at desc);
create index agent_runs_agent_created_idx on public.agent_runs(agent_id, created_at desc);
create index agent_runs_worker_queue_idx on public.agent_runs(created_at)
  where status = 'queued';
create index agent_runs_correlation_idx on public.agent_runs(correlation_id);

create table public.agent_run_events (
  id bigint generated always as identity primary key,
  run_id uuid not null,
  workspace_id uuid not null,
  sequence bigint not null check (sequence > 0),
  correlation_id uuid not null,
  event_type text not null check (event_type in (
    'run.started', 'run.progress', 'run.output.delta', 'run.output.completed',
    'run.waiting_approval', 'run.failed', 'run.cancelled'
  )),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint agent_run_events_sequence_unique unique (run_id, sequence),
  constraint agent_run_events_run_workspace_fk
    foreign key (run_id, workspace_id, correlation_id)
    references public.agent_runs(id, workspace_id, correlation_id) on delete cascade,
  constraint agent_run_events_payload_bounded check (octet_length(payload::text) <= 65536)
);

create index agent_run_events_workspace_run_idx
  on public.agent_run_events(workspace_id, run_id, sequence);

create trigger agents_updated_at
  before update on public.agents
  for each row execute function private.set_updated_at();

create trigger agent_runs_updated_at
  before update on public.agent_runs
  for each row execute function private.set_updated_at();

create or replace function private.set_agent_run_cancelled_at()
returns trigger language plpgsql security definer set search_path=''
as $
begin
  if new.status = 'cancelled' and old.status <> 'cancelled'
    and (select auth.uid()) is not null then
    new.finished_at := now();
  end if;
  return new;
end;
$;
revoke all on function private.set_agent_run_cancelled_at() from public, anon, authenticated;

create trigger agent_runs_cancelled_at
  before update of status on public.agent_runs
  for each row execute function private.set_agent_run_cancelled_at();

create or replace function private.guard_agent_run_status_transition()
returns trigger language plpgsql security definer set search_path=''
as $
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'queued' and new.status in ('running', 'cancelled'))
    or (old.status = 'running' and new.status in ('waiting_approval', 'completed', 'failed', 'cancelled'))
    or (old.status = 'waiting_approval' and new.status in ('running', 'failed', 'cancelled'))
  ) then
    raise exception 'invalid agent run status transition: % -> %', old.status, new.status
      using errcode = '23514';
  end if;

  if new.status = 'running' and new.started_at is null then
    new.started_at := now();
  end if;
  if new.status in ('completed', 'failed', 'cancelled') and new.finished_at is null then
    new.finished_at := now();
  end if;
  return new;
end;
$;
revoke all on function private.guard_agent_run_status_transition() from public, anon, authenticated;

create trigger agent_runs_status_transition
  before update of status on public.agent_runs
  for each row execute function private.guard_agent_run_status_transition();



alter table public.agents enable row level security;
alter table public.agents force row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_runs force row level security;
alter table public.agent_run_events enable row level security;
alter table public.agent_run_events force row level security;

grant select, delete on public.agents to authenticated;
grant insert (
  workspace_id, created_by, name, instructions, provider_id, model_id,
  tool_allowlist, autonomy_level, max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant update (
  name, instructions, provider_id, model_id, tool_allowlist, autonomy_level,
  max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant select on public.agent_runs to authenticated;
grant insert (
  workspace_id, agent_id, created_by, idempotency_key, input, correlation_id
) on public.agent_runs to authenticated;
grant update (status) on public.agent_runs to authenticated;
grant select on public.agent_run_events to authenticated;

grant all on public.agents, public.agent_runs, public.agent_run_events to service_role;
grant usage, select on sequence public.agent_run_events_id_seq to service_role;

create policy agents_select_workspace_member
  on public.agents for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agents_insert_workspace_member
  on public.agents for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy agents_update_owner_or_manager
  on public.agents for update to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  )
  with check (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agents_delete_owner_or_manager
  on public.agents for delete to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agent_runs_select_workspace_member
  on public.agent_runs for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agent_runs_insert_creator
  on public.agent_runs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'queued'
    and output is null
    and error_code is null
    and started_at is null
    and finished_at is null
    and (select private.is_workspace_member(workspace_id))
    and exists (
      select 1 from public.agents a
      where a.id = agent_runs.agent_id and a.workspace_id = agent_runs.workspace_id
    )
  );

-- Authenticated users may cancel their own non-terminal runs, but cannot promote
-- queued work to running/completed or modify output, ownership, or execution metadata.
create policy agent_runs_cancel_own
  on public.agent_runs for update to authenticated
  using (
    created_by = (select auth.uid())
    and status in ('queued', 'running', 'waiting_approval')
    and (select private.is_workspace_member(workspace_id))
  )
  with check (
    created_by = (select auth.uid())
    and status = 'cancelled'
    and (select private.is_workspace_member(workspace_id))
  );

create policy agent_run_events_select_workspace_member
  on public.agent_run_events for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

comment on table public.agents is
  'Workspace-scoped agent definitions. Provider credentials are never stored in this table.';
comment on table public.agent_runs is
  'Durable agent execution records; worker lifecycle writes use the server-side service role.';
comment on table public.agent_run_events is
  'Append-only ordered runtime events; authenticated clients have read-only access.';
),
  input text not null check (length(btrim(input)) between 1 and 32000),
  status text not null default 'queued'
    check (status in ('queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled')),
  output text,
  error_code text,
  correlation_id uuid not null default gen_random_uuid(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint agent_runs_id_workspace_unique unique (id, workspace_id),
  constraint agent_runs_agent_workspace_fk
    foreign key (agent_id, workspace_id) references public.agents(id, workspace_id) on delete cascade,
  constraint agent_runs_idempotency_unique unique (workspace_id, created_by, idempotency_key),
  constraint agent_runs_finished_state check (
    (status in ('completed', 'failed', 'cancelled') and finished_at is not null)
    or (status not in ('completed', 'failed', 'cancelled'))
  )
);

create index agent_runs_workspace_created_idx on public.agent_runs(workspace_id, created_at desc);
create index agent_runs_agent_created_idx on public.agent_runs(agent_id, created_at desc);
create index agent_runs_worker_queue_idx on public.agent_runs(created_at)
  where status = 'queued';
create index agent_runs_correlation_idx on public.agent_runs(correlation_id);

create table public.agent_run_events (
  id bigint generated always as identity primary key,
  run_id uuid not null,
  workspace_id uuid not null,
  sequence bigint not null check (sequence > 0),
  correlation_id uuid not null,
  event_type text not null check (event_type in (
    'run.started', 'run.progress', 'run.output.delta', 'run.output.completed',
    'run.waiting_approval', 'run.failed', 'run.cancelled'
  )),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint agent_run_events_sequence_unique unique (run_id, sequence),
  constraint agent_run_events_run_workspace_fk
    foreign key (run_id, workspace_id) references public.agent_runs(id, workspace_id) on delete cascade
);

create index agent_run_events_workspace_run_idx
  on public.agent_run_events(workspace_id, run_id, sequence);

create trigger agents_updated_at
  before update on public.agents
  for each row execute function private.set_updated_at();

create trigger agent_runs_updated_at
  before update on public.agent_runs
  for each row execute function private.set_updated_at();

alter table public.agents enable row level security;
alter table public.agents force row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_runs force row level security;
alter table public.agent_run_events enable row level security;
alter table public.agent_run_events force row level security;

grant select, delete on public.agents to authenticated;
grant insert (
  workspace_id, created_by, name, instructions, provider_id, model_id,
  tool_allowlist, autonomy_level, max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant update (
  name, instructions, provider_id, model_id, tool_allowlist, autonomy_level,
  max_steps, timeout_ms, max_output_tokens
) on public.agents to authenticated;
grant select on public.agent_runs to authenticated;
grant insert (
  workspace_id, agent_id, created_by, idempotency_key, input, correlation_id
) on public.agent_runs to authenticated;
grant update (status, finished_at) on public.agent_runs to authenticated;
grant select on public.agent_run_events to authenticated;

grant all on public.agents, public.agent_runs, public.agent_run_events to service_role;
grant usage, select on sequence public.agent_run_events_id_seq to service_role;

create policy agents_select_workspace_member
  on public.agents for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agents_insert_workspace_member
  on public.agents for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and (select private.is_workspace_member(workspace_id))
  );

create policy agents_update_owner_or_manager
  on public.agents for update to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  )
  with check (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agents_delete_owner_or_manager
  on public.agents for delete to authenticated
  using (
    (select private.is_workspace_member(workspace_id))
    and (created_by = (select auth.uid()) or (select private.can_manage_workspace(workspace_id)))
  );

create policy agent_runs_select_workspace_member
  on public.agent_runs for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

create policy agent_runs_insert_creator
  on public.agent_runs for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'queued'
    and output is null
    and error_code is null
    and started_at is null
    and finished_at is null
    and (select private.is_workspace_member(workspace_id))
    and exists (
      select 1 from public.agents a
      where a.id = agent_runs.agent_id and a.workspace_id = agent_runs.workspace_id
    )
  );

-- Authenticated users may cancel their own non-terminal runs, but cannot promote
-- queued work to running/completed or modify output, ownership, or execution metadata.
create policy agent_runs_cancel_own
  on public.agent_runs for update to authenticated
  using (
    created_by = (select auth.uid())
    and status in ('queued', 'running', 'waiting_approval')
    and (select private.is_workspace_member(workspace_id))
  )
  with check (
    created_by = (select auth.uid())
    and status = 'cancelled'
    and (select private.is_workspace_member(workspace_id))
  );

create policy agent_run_events_select_workspace_member
  on public.agent_run_events for select to authenticated
  using ((select private.is_workspace_member(workspace_id)));

comment on table public.agents is
  'Workspace-scoped agent definitions. Provider credentials are never stored in this table.';
comment on table public.agent_runs is
  'Durable agent execution records; worker lifecycle writes use the server-side service role.';
comment on table public.agent_run_events is
  'Append-only ordered runtime events; authenticated clients have read-only access.';

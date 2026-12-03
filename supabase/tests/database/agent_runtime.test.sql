begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

select ok(to_regclass('public.agents') is not null, 'agent definitions table exists');
select ok(to_regclass('public.agent_runs') is not null, 'durable agent runs table exists');
select ok(to_regclass('public.agent_run_events') is not null, 'agent run events table exists');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.agents'::regclass), 'agent definitions force RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.agent_runs'::regclass), 'agent runs force RLS');
select ok((select relrowsecurity and relforcerowsecurity from pg_class where oid='public.agent_run_events'::regclass), 'agent events force RLS');
select ok(not has_table_privilege('anon','public.agents','select'), 'anon cannot read agent definitions');
select ok(has_table_privilege('authenticated','public.agents','select'), 'authenticated can read authorized agent definitions');
select ok(not has_table_privilege('authenticated','public.agent_run_events','insert'), 'authenticated clients cannot forge runtime events');
select ok(has_table_privilege('service_role','public.agent_run_events','insert'), 'server worker can append runtime events');

insert into auth.users(id,email,raw_user_meta_data)
values
 ('f0600000-0000-4000-8000-000000000001','phase06-owner@test.local','{}'),
 ('f0600000-0000-4000-8000-000000000002','phase06-outsider@test.local','{}');

insert into public.workspaces(id,name,kind,created_by)
values ('f0600000-0000-4000-8000-000000000010','Phase 06 Test Workspace','personal','f0600000-0000-4000-8000-000000000001');

set local role authenticated;
set local request.jwt.claims = '{"sub":"f0600000-0000-4000-8000-000000000001","email":"phase06-owner@test.local","role":"authenticated"}';

insert into public.agents(
  id,workspace_id,created_by,name,instructions,provider_id,model_id
) values (
  'f0600000-0000-4000-8000-000000000020',
  'f0600000-0000-4000-8000-000000000010',
  'f0600000-0000-4000-8000-000000000001',
  'Test agent','Answer test prompts.','test-provider','test-model'
);

insert into public.agent_runs(
  id,workspace_id,agent_id,created_by,idempotency_key,input
) values (
  'f0600000-0000-4000-8000-000000000030',
  'f0600000-0000-4000-8000-000000000010',
  'f0600000-0000-4000-8000-000000000020',
  'f0600000-0000-4000-8000-000000000001',
  'phase06-test-run-1','Test run input'
);

select is((select count(*) from public.agent_runs),1::bigint,'workspace creator can create and read an agent run');
select throws_ok(
  $$update public.agent_runs set status='completed' where id='f0600000-0000-4000-8000-000000000030'$$,
  '23514', null, 'invalid queued-to-completed transition is rejected'
);
select lives_ok(
  $$update public.agent_runs set status='cancelled' where id='f0600000-0000-4000-8000-000000000030'$$,
  'run creator can cancel a non-terminal run'
);
select ok(
  (select finished_at is not null from public.agent_runs where id='f0600000-0000-4000-8000-000000000030'),
  'cancellation records a server timestamp'
);
select throws_ok(
  $$insert into public.agent_run_events(run_id,workspace_id,sequence,correlation_id,event_type) select id,workspace_id,1,correlation_id,'run.started' from public.agent_runs where id='f0600000-0000-4000-8000-000000000030'$$,
  '42501', null, 'authenticated clients cannot append runtime events'
);
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"f0600000-0000-4000-8000-000000000002","email":"phase06-outsider@test.local","role":"authenticated"}';
select is((select count(*) from public.agent_runs),0::bigint,'non-member cannot read another workspace agent runs');
reset role;

select * from finish();
rollback;

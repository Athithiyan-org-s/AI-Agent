begin;
create extension if not exists pgtap with schema extensions;
select plan(75);

-- Synthetic identities. Auth inserts provision profile and personal workspaces.

insert into auth.users(id,email,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','alice@test.local','{}'),
 ('22222222-2222-4222-8222-222222222222','bob@test.local','{}'),
 ('33333333-3333-4333-8333-333333333333','charlie@test.local','{}'),
 ('44444444-4444-4444-8444-444444444444','dave@test.local','{}'),
 ('55555555-5555-4555-8555-555555555555','eve@test.local','{}'),
 ('66666666-6666-4666-8666-666666666666','expired@test.local','{}');

select is((select count(*) from public.workspaces where created_by='11111111-1111-4111-8111-111111111111' and kind='personal'),1::bigint,'signup provisions exactly one personal workspace');
-- Replace trigger-generated personal fixtures with stable ids used in policy assertions.
delete from public.workspaces where kind='personal' and created_by in ('11111111-1111-4111-8111-111111111111','33333333-3333-4333-8333-333333333333');
insert into public.organizations(id,name,slug,created_by)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Example Org','example-org','11111111-1111-4111-8111-111111111111');
insert into public.workspaces(id,organization_id,name,kind,created_by) values
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Example Org','organization','11111111-1111-4111-8111-111111111111'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc',null,'Alice Personal','personal','11111111-1111-4111-8111-111111111111'),
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd',null,'Charlie Personal','personal','33333333-3333-4333-8333-333333333333');
insert into public.workspace_members(workspace_id,user_id,role,status,joined_at) values
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','22222222-2222-4222-8222-222222222222','admin','active',now()),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','55555555-5555-4555-8555-555555555555','manager','active',now()),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','22222222-2222-4222-8222-222222222222','member','active',now()),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','33333333-3333-4333-8333-333333333333','member','revoked',null);

insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by,created_at,updated_at)
values
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','dave@test.local','member',encode(extensions.digest('dave-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111',now(),now()),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','expired@test.local','viewer',encode(extensions.digest('expired-invite-token-0123456789abcdef','sha256'),'hex'),now()-interval '1 day','11111111-1111-4111-8111-111111111111',now()-interval '2 days',now()-interval '2 days');

select ok(not has_table_privilege('anon','public.profiles','select'),'anon has no profile SELECT grant');
select ok(not has_table_privilege('anon','public.audit_events','select'),'audit history is not exposed to anon');

set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","email":"alice@test.local","role":"authenticated"}';
select is((select count(*) from public.profiles),1::bigint,'profile RLS returns only current user');
select lives_ok($$update public.profiles set display_name='Alice' where user_id='11111111-1111-4111-8111-111111111111'$$,'profile owner can update own profile');
select throws_ok($$insert into public.profiles(user_id) values ('22222222-2222-4222-8222-222222222222')$$,'42501',null,'profile insert is not exposed to users');

select lives_ok($q$select public.create_organization_workspace('RPC Test Org','rpc-test-org','RPC Test Workspace')$q$,'owner can provision an organization through invoker RPC');

select ok(not (select prosecdef from pg_proc where oid='public.create_organization_workspace(text,text,text)'::regprocedure),'organization provisioning public RPC is SECURITY INVOKER');
select is((select count(*) from public.organizations),2::bigint,'organization creator can read their two organizations');
select is((select count(*) from public.workspaces where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),1::bigint,'owner can read org workspace');
select is((select count(*) from public.workspace_members where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),3::bigint,'owner can read all workspace members');
select lives_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','new-member@test.local','admin',encode(extensions.digest('new-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111')$$,'owner can invite admin');
select throws_ok($q$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','owner2@test.local','owner',encode(extensions.digest('owner-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111')$q$,'42501',null,'RLS rejects owner role invitations');
reset role;
select throws_ok($q$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','owner3@test.local','owner',encode(extensions.digest('owner-invite-token-0123456789abcde0','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111')$q$,'23514',null,'database constraint rejects owner invitation role');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","email":"alice@test.local","role":"authenticated"}';
select throws_ok($$insert into public.workspaces(id,organization_id,name,kind,created_by) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','Duplicate','organization','11111111-1111-4111-8111-111111111111')$$,'42501',null,'organization creator cannot create a second organization workspace');
select is((select token_hash from public.invitations where invited_email='dave@test.local'),encode(extensions.digest('dave-invite-token-0123456789abcdef','sha256'),'hex'),'only the token digest is stored');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","email":"bob@test.local","role":"authenticated"}';
select is((select count(*) from public.organizations),1::bigint,'organization admin can read org');
select ok((select count(*) from public.audit_events where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')>0,'workspace admin can read audit events');
select is((select count(*) from public.workspace_members where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),3::bigint,'admin can view workspace members');
select lives_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','bob-invite@test.local','viewer',encode(extensions.digest('bob-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','22222222-2222-4222-8222-222222222222')$$,'admin can invite viewer');
select throws_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','admin-invite@test.local','admin',encode(extensions.digest('admin-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','22222222-2222-4222-8222-222222222222')$$,'42501',null,'admin cannot grant admin role');
select is((select count(*) from public.workspaces where id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'),1::bigint,'member can access workspace');
select is((select count(*) from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'),1::bigint,'member sees only own membership row');
select is((select count(*) from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and role='admin'),0::bigint,'member cannot see hidden admin data');
select lives_ok($$update public.workspace_members set role='admin' where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and user_id='22222222-2222-4222-8222-222222222222'$$,'self-escalation update is safely a no-op');
select is((select role from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and user_id='22222222-2222-4222-8222-222222222222'),'member','self role remains member');
select throws_ok($$insert into public.workspace_members(workspace_id,user_id,role,status,joined_at) values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','22222222-2222-4222-8222-222222222222','owner','active',now())$$,'42501',null,'member cannot add themselves to another workspace');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-4555-8555-555555555555","email":"eve@test.local","role":"authenticated"}';
select is((select count(*) from public.organizations),1::bigint,'manager has organization workspace access');
select lives_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','manager-invite@test.local','viewer',encode(extensions.digest('manager-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','55555555-5555-4555-8555-555555555555')$$,'manager can invite viewer');
select throws_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','manager-admin@test.local','admin',encode(extensions.digest('manager-admin-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','55555555-5555-4555-8555-555555555555')$$,'42501',null,'manager cannot invite admin');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","email":"charlie@test.local","role":"authenticated"}';
select is((select count(*) from public.organizations),0::bigint,'unrelated user cannot read organization');
select is((select count(*) from public.audit_events where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),0::bigint,'nonmember cannot read tenant audit history');
select is((select count(*) from public.workspaces where id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'),0::bigint,'non-member cannot read Alice workspace');
select is((select count(*) from public.workspaces where id='dddddddd-dddd-4ddd-8ddd-dddddddddddd'),1::bigint,'user can read own workspace');
select is((select count(*) from public.workspaces where id='cccccccc-cccc-4ccc-8ccc-cccccccccccc'),0::bigint,'revoked membership loses workspace access');
select throws_ok($$insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','charlie-invite@test.local','viewer',encode(extensions.digest('charlie-invite-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','33333333-3333-4333-8333-333333333333')$$,'42501',null,'non-member cannot create invitation');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","email":"bob@test.local","role":"authenticated"}';
select throws_ok($$select public.accept_workspace_invitation('dave-invite-token-0123456789abcdef')$$,'42501',null,'invitation email must match authenticated identity');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","email":"dave@test.local","role":"authenticated"}';
select is(public.accept_workspace_invitation('dave-invite-token-0123456789abcdef'),'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid,'invitee accepts matching email invitation');
select is((select role from public.workspace_members where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and user_id='44444444-4444-4444-8444-444444444444'),'member','acceptance grants invitation role');
select throws_ok($$select public.accept_workspace_invitation('dave-invite-token-0123456789abcdef')$$,'22023',null,'accepted invitation cannot be replayed');
select throws_ok($$select public.accept_workspace_invitation('expired-invite-token-0123456789abcdef')$$,'42501',null,'another email cannot mutate an expired invitation');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"66666666-6666-4666-8666-666666666666","email":"expired@test.local","role":"authenticated"}';
select is(public.accept_workspace_invitation('expired-invite-token-0123456789abcdef'),null::uuid,'expired invitation returns no workspace without raising');
reset role;
select is((select status from public.invitations where invited_email='expired@test.local'),'expired','expired invitation status is durably persisted');
select ok(exists(select 1 from public.audit_events where event_type='workspace.invitation.expired' and workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and metadata->>'email'='expired@test.local'),'expiration transition records an audit event');

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","email":"bob@test.local","role":"authenticated"}';
select lives_ok($$insert into storage.objects(bucket_id,name,owner_id) values ('workspace-files','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/22222222-2222-4222-8222-222222222222/member.txt','22222222-2222-4222-8222-222222222222')$$,'workspace member can upload to own path');
select throws_ok($$insert into storage.objects(bucket_id,name,owner_id) values ('workspace-files','dddddddd-dddd-4ddd-8ddd-dddddddddddd/22222222-2222-4222-8222-222222222222/cross.txt','22222222-2222-4222-8222-222222222222')$$,'42501',null,'non-member cannot upload cross-workspace object');
select is((select count(*) from storage.objects where bucket_id='workspace-files' and name like 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/%'),1::bigint,'member sees workspace private file');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","email":"charlie@test.local","role":"authenticated"}';
select is((select count(*) from storage.objects where bucket_id='workspace-files' and name like 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/%'),0::bigint,'non-member cannot read private workspace object');
select ok(exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='workspace_files_delete_owner_or_admin'),'storage delete policy is installed');
select ok(coalesce((select qual like '%can_manage_workspace%' and qual like '%auth.uid%' from pg_policies where schemaname='storage' and tablename='objects' and policyname='workspace_files_delete_owner_or_admin'),false),'storage delete policy scopes owner/admin and uploader paths');
reset role;


-- Phase 04 invitation resend and rejection lifecycle.
insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by)
values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','charlie@test.local','viewer',encode(extensions.digest('charlie-reject-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111');
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","email":"charlie@test.local","role":"authenticated"}';
select lives_ok($q$select public.reject_workspace_invitation('charlie-reject-token-0123456789abcdef')$q$,'invitee can reject a matching invitation');
reset role;
select is((select status from public.invitations where invited_email='charlie@test.local'),'rejected','rejection transitions invitation to rejected');
insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by)
values ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','resend@test.local','viewer',encode(extensions.digest('resend-old-token-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","email":"alice@test.local","role":"authenticated"}';
select lives_ok($q$select public.resend_workspace_invitation((select id from public.invitations where invited_email='resend@test.local'),encode(extensions.digest('resend-new-token-0123456789abcdef','sha256'),'hex'),now()+interval '7 days')$q$,'authorized owner can resend and rotate invitation token');
reset role;
select is((select token_hash from public.invitations where invited_email='resend@test.local'),encode(extensions.digest('resend-new-token-0123456789abcdef','sha256'),'hex'),'resend stores only new token digest');
select ok((select last_resent_at is not null from public.invitations where invited_email='resend@test.local'),'resend timestamp is persisted for cooldown enforcement');
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","email":"alice@test.local","role":"authenticated"}';
select throws_ok($q$select public.resend_workspace_invitation((select id from public.invitations where invited_email='resend@test.local'),encode(extensions.digest('resend-third-token-0123456789abcdef','sha256'),'hex'),now()+interval '7 days')$q$,'P0001',null,'database rejects an immediate repeated resend');
reset role;


-- Workspace settings RPC is atomic and owner/admin guarded.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","email":"alice@test.local","role":"authenticated"}';
select lives_ok($q$select public.update_workspace_settings('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Renamed Workspace','Renamed Org','example-org-renamed')$q$,'owner can atomically update organization workspace settings');
reset role;
select is((select name from public.organizations where slug='example-org-renamed'),'Renamed Org','organization settings update name and slug');
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","email":"charlie@test.local","role":"authenticated"}';
select throws_ok($q$select public.update_workspace_settings('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','Unauthorized Rename',null,null)$q$,'42501',null,'nonmember cannot update workspace settings');
reset role;

select is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('accept_workspace_invitation','reject_workspace_invitation','resend_workspace_invitation','create_organization_workspace') and not p.prosecdef),4::bigint,'all exposed privileged RPC wrappers are SECURITY INVOKER');
select is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='private' and p.proname in ('accept_workspace_invitation_impl','reject_workspace_invitation_impl','resend_workspace_invitation_impl','create_organization_workspace_impl') and p.prosecdef),4::bigint,'all privileged RPC implementations remain private SECURITY DEFINER functions');
select is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('accept_workspace_invitation','reject_workspace_invitation','resend_workspace_invitation','create_organization_workspace') and has_function_privilege('anon',p.oid,'EXECUTE')),0::bigint,'anonymous users cannot execute privileged RPC wrappers');
select is((select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('accept_workspace_invitation','reject_workspace_invitation','resend_workspace_invitation','create_organization_workspace') and has_function_privilege('authenticated',p.oid,'EXECUTE')),4::bigint,'authenticated users can execute only the intended public RPC wrappers');
-- Phase 04 #35: reject all pre-existing membership states without reactivation
-- or role changes, preserving the invitation until an administrator resolves it.
insert into public.workspace_members(workspace_id,user_id,role,status,joined_at) values
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','44444444-4444-4444-8444-444444444444','viewer','pending',null),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','55555555-5555-4555-8555-555555555555','manager','suspended',now());
insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by) values
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','bob@test.local','viewer',encode(extensions.digest('existing-active-invite-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','dave@test.local','viewer',encode(extensions.digest('existing-pending-invite-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','eve@test.local','viewer',encode(extensions.digest('existing-suspended-invite-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','charlie@test.local','viewer',encode(extensions.digest('existing-revoked-invite-0123456789abcdef','sha256'),'hex'),now()+interval '1 day','11111111-1111-4111-8111-111111111111');

set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","email":"bob@test.local","role":"authenticated"}';
select throws_ok($q$select public.accept_workspace_invitation('existing-active-invite-0123456789abcdef')$q$,'PT409','workspace membership already exists','active membership receives deterministic conflict');
reset role;
select is((select role || ':' || status from public.workspace_members where workspace_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and user_id='22222222-2222-4222-8222-222222222222'),'admin:active','active membership remains unchanged');
select is((select status || ':' || (accepted_at is null)::text from public.invitations where token_hash=encode(extensions.digest('existing-active-invite-0123456789abcdef','sha256'),'hex')),'pending:true','active conflict does not consume invitation');

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-8444-444444444444","email":"dave@test.local","role":"authenticated"}';
select throws_ok($q$select public.accept_workspace_invitation('existing-pending-invite-0123456789abcdef')$q$,'PT409','workspace membership already exists','pending membership receives deterministic conflict');
reset role;
select is((select role || ':' || status from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and user_id='44444444-4444-4444-8444-444444444444'),'viewer:pending','pending membership remains unchanged');
select is((select status || ':' || (accepted_at is null)::text from public.invitations where token_hash=encode(extensions.digest('existing-pending-invite-0123456789abcdef','sha256'),'hex')),'pending:true','pending conflict does not consume invitation');

set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-4555-8555-555555555555","email":"eve@test.local","role":"authenticated"}';
select throws_ok($q$select public.accept_workspace_invitation('existing-suspended-invite-0123456789abcdef')$q$,'PT409','workspace membership already exists','suspended membership receives deterministic conflict');
reset role;
select is((select role || ':' || status from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and user_id='55555555-5555-4555-8555-555555555555'),'manager:suspended','suspended membership remains unchanged');
select is((select status || ':' || (accepted_at is null)::text from public.invitations where token_hash=encode(extensions.digest('existing-suspended-invite-0123456789abcdef','sha256'),'hex')),'pending:true','suspended conflict does not consume invitation');

set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-4333-8333-333333333333","email":"charlie@test.local","role":"authenticated"}';
select throws_ok($q$select public.accept_workspace_invitation('existing-revoked-invite-0123456789abcdef')$q$,'PT409','workspace membership already exists','revoked membership receives deterministic conflict');
reset role;
select is((select role || ':' || status from public.workspace_members where workspace_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc' and user_id='33333333-3333-4333-8333-333333333333'),'member:revoked','revoked membership remains unchanged');
select is((select status || ':' || (accepted_at is null)::text from public.invitations where token_hash=encode(extensions.digest('existing-revoked-invite-0123456789abcdef','sha256'),'hex')),'pending:true','revoked conflict does not consume invitation');

select * from finish();
rollback;

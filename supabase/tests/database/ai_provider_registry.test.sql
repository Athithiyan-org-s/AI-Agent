begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

select is((select count(*) from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname in ('ai_catalog_snapshots','ai_model_registry','ai_free_accounts','ai_model_free_evidence','ai_free_quota_reservations')
 and c.relrowsecurity and c.relforcerowsecurity),5::bigint,'all five tables enforce RLS');
select ok(not has_table_privilege('anon','public.ai_model_registry','select'),'anonymous cannot read registry');
select ok(not has_table_privilege('authenticated','public.ai_free_accounts','select'),'account metadata is private');
select ok(not has_table_privilege('authenticated','public.ai_free_quota_reservations','insert'),'users cannot forge reservations');
select ok(not has_function_privilege('authenticated','public.store_ai_catalog_snapshot(jsonb)','execute'),'users cannot publish catalog');
select ok(not has_function_privilege('anon','public.reserve_ai_free_request(uuid,uuid,text,uuid,uuid)','execute'),'anonymous cannot reserve');
select ok(not has_function_privilege('authenticated','public.reserve_ai_free_request(uuid,uuid,text,uuid,uuid)','execute'),'authenticated cannot reserve directly');
select ok(not (select prosecdef from pg_proc where oid='public.reserve_ai_free_request(uuid,uuid,text,uuid,uuid)'::regprocedure),'reservation is SECURITY INVOKER');

-- Synthetic identities, scoped to this rolled-back test transaction.
insert into auth.users(id,email,raw_user_meta_data) values
 ('71717171-7171-4171-8171-717171717171','registry-owner@test.local','{}'),
 ('72727272-7272-4272-8272-727272727272','registry-other@test.local','{}');

-- Reuse the personal workspace and owner membership provisioned on signup.

select ok(not has_function_privilege('authenticated','public.read_ai_catalog_snapshot()','execute'),'authenticated cannot read registry RPC directly');
set local role service_role;
select is(public.read_ai_catalog_snapshot(),null::jsonb,'empty registry is unavailable');
-- Generate 201 synthetic records, not 201 verified free providers/models.
select lives_ok($q$
  select public.store_ai_catalog_snapshot(jsonb_build_object(
    'discoveredAt',now(),'totalDiscovered',201,'zeroPriceCandidates',201,'verifiedHostedFree',0,
    'models',(select jsonb_agg(jsonb_build_object(
      'providerId','openrouter','providerModelId','fixture/model-'||n||':free',
      'displayName','Synthetic '||n,'inputModalities',array['text'],'outputModalities',array['text'],
      'contextWindow',8192,'accessClass','unknown','catalogZeroPriceCandidate',true,
      'discoveredAt',now(),'evidenceUrl','https://openrouter.ai/api/v1/models',
      'verificationStatus','unknown','freeEligible',false,'commercialUse','unknown','paymentMethodRequired','unknown'
    )) from generate_series(1,201) n)
  ))
$q$,'service stores a 201-row synthetic snapshot');
select is((select count(*) from public.ai_model_registry),201::bigint,'normalized records persisted');
select is((public.read_ai_catalog_snapshot()->>'totalDiscovered')::integer,201,'fresh snapshot reads all persisted models');
select is((public.read_ai_catalog_snapshot()->>'verifiedHostedFree')::integer,0,'persistent discovery remains unverified');
select throws_ok($q$select public.store_ai_catalog_snapshot(public.read_ai_catalog_snapshot())$q$,'PT429',null,'refresh publication is rate limited');
select throws_ok($q$select public.store_ai_catalog_snapshot('{"models":[],"verifiedHostedFree":1}'::jsonb)$q$,'22023',null,'catalog cannot assert verified entitlement');

insert into public.ai_free_accounts(id,provider_id)
values ('74747474-7474-4474-8474-747474747474','openrouter');

select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'FREE_PROVIDER_NOT_VERIFIED','unknown account blocked');
update public.ai_free_accounts set enabled=true,free_only_confirmed=true,no_payment_required=true,paid_overage_disabled=true,auto_topup_disabled=true,verified_at=now(),expires_at=now()+interval '1 hour',quota_start=now()-interval '1 minute',quota_end=now()+interval '1 hour',quota_limit=1
where id='74747474-7474-4474-8474-747474747474';
select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'FREE_PROVIDER_NOT_VERIFIED','catalog candidate without evidence blocked');

insert into public.ai_model_free_evidence(account_id,model_id,access_class,enabled,callable_verified,pricing_zero,terms_approved,data_policy_approved,endpoint,evidence_url,verified_at,expires_at)
values ('74747474-7474-4474-8474-747474747474','fixture/model-1:free','trial',true,true,true,true,true,'https://openrouter.ai/api/v1/chat/completions','https://openrouter.ai/collections/free-models',now(),now()+interval '1 hour');
select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'FREE_PROVIDER_NOT_VERIFIED','trial evidence blocked');
update public.ai_model_free_evidence set access_class='limited_free' where account_id='74747474-7474-4474-8474-747474747474';
select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'72727272-7272-4272-8272-727272727272'),'FORBIDDEN','nonmember cannot reserve');
select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'RESERVED','synthetic verified fixture reserves one local request');
select is(public.reserve_ai_free_request('75757575-7575-4575-8575-757575757575','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'ALREADY_RESERVED','same request does not reserve twice');
select is(public.reserve_ai_free_request('76767676-7676-4676-8676-767676767676','74747474-7474-4474-8474-747474747474','fixture/model-1:free',(select id from public.workspaces where created_by='71717171-7171-4171-8171-717171717171' and kind='personal'),'71717171-7171-4171-8171-717171717171'),'FREE_CAPACITY_EXHAUSTED','next request exceeds account cap');
select is((select quota_used from public.ai_free_accounts where id='74747474-7474-4474-8474-747474747474'),1,'exactly one request counted');
reset role;
select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

select ok((select relrowsecurity and relforcerowsecurity from pg_class
  where oid='private.ai_provider_vault_bindings'::regclass),'vault references force RLS');
select ok(not has_table_privilege('authenticated','private.ai_provider_vault_bindings','select'),'user cannot read vault references');
select ok(not has_table_privilege('service_role','private.ai_provider_vault_bindings','select'),'Data API service role cannot read bindings');
select ok(not has_function_privilege('service_role','private.read_ai_vault_credential(uuid,uuid,text)','execute'),'Data API role cannot decrypt bound key');
select ok(not has_function_privilege('authenticated','private.bind_ai_vault_credential(uuid,uuid)','execute'),'user cannot bind credentials');
select ok(not has_function_privilege('anon','public.store_ai_direct_catalog_snapshot(jsonb)','execute'),'anonymous cannot publish');
select ok(not has_function_privilege('authenticated','public.read_ai_direct_catalog_snapshot(text)','execute'),'user cannot read private direct catalog');
select ok(not has_function_privilege('authenticated','public.read_ai_workspace_usage(uuid,uuid,timestamptz,timestamptz)','execute'),'user cannot select arbitrary usage actor');

insert into public.ai_free_accounts(id,provider_id,enabled,free_only_confirmed,no_payment_required,paid_overage_disabled,auto_topup_disabled,verified_at,expires_at)
values('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1','openrouter',true,true,true,true,true,now(),now()+interval '1 hour');
create temp table gateway_credentials(name text primary key,credential_id uuid);
insert into gateway_credentials values ('first',private.bind_ai_vault_credential(
 'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',vault.create_secret('synthetic-test-only-one')));
select ok(not (select enabled from public.ai_free_accounts where id='a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1'),'binding disables previously enabled account');
select is(private.read_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),'openrouter'),null::text,'unverified binding does not decrypt');
select ok(private.verify_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),clock_timestamp(),clock_timestamp()+interval '1 hour'),'operator can record verification');
select ok(not (select enabled from public.ai_free_accounts where id='a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1'),'verification does not enable execution');
update public.ai_free_accounts set enabled=true,free_only_confirmed=true,no_payment_required=true,paid_overage_disabled=true,auto_topup_disabled=true,verified_at=now(),expires_at=now()+interval '1 hour' where id='a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1';
select ok(private.read_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),'openrouter')='synthetic-test-only-one','private operator reads correct synthetic key');
select is(private.read_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),'groq'),null::text,'wrong provider cannot decrypt');
insert into gateway_credentials values ('second',private.bind_ai_vault_credential(
 'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',vault.create_secret('synthetic-test-only-two')));
select is(private.read_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),'openrouter'),null::text,'rotation revokes old credential');
select ok(not private.verify_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='first'),clock_timestamp(),clock_timestamp()+interval '1 hour'),'revoked binding cannot reactivate');
select ok(private.revoke_ai_vault_credential('a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',(select credential_id from gateway_credentials where name='second')),'operator revokes current reference');
select is((select count(*) from public.audit_events where event_type in ('ai.credential_bound','ai.credential_verified','ai.credential_revoked') and metadata->>'accountId'='a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1'),4::bigint,'credential lifecycle audited without secret');

create function pg_temp.direct_fixture(provider text,model text, stamp timestamptz default now()) returns jsonb language sql security invoker as $$
 select jsonb_build_object('providerId',provider,'discoveredAt',stamp,'totalDiscovered',1,
   'verifiedHostedFree',0,'zeroPriceCandidates',0,'models',jsonb_build_array(jsonb_build_object(
     'providerId',provider,'providerModelId',model,'displayName','Synthetic direct model',
     'discoveredAt',stamp,'evidenceUrl',case provider when 'gemini' then 'https://generativelanguage.googleapis.com/v1beta/models' else 'https://api.groq.com/openai/v1/models' end,
     'inputModalities','[]'::jsonb,'outputModalities','[]'::jsonb,'reportedMethods','[]'::jsonb,
     'contextWindow',null,'inputTokenLimit',null,'outputTokenLimit',128,'accessClass','unknown',
     'verificationStatus','unknown','commercialUse','unknown','paymentMethodRequired','unknown',
     'freeEligible',false,'catalogZeroPriceCandidate',false)))
$$;
insert into auth.users(id,email,raw_user_meta_data) values
 ('a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2','gateway-owner@example.test','{}'),
 ('a3a3a3a3-a3a3-43a3-83a3-a3a3a3a3a3a3','gateway-other@example.test','{}');

set local role service_role;
select is(public.read_ai_direct_catalog_snapshot('groq'),null::jsonb,'missing direct snapshot unavailable');
select throws_ok($q$select public.store_ai_direct_catalog_snapshot(pg_temp.direct_fixture('groq','fixture-model')||'{"verifiedHostedFree":1}'::jsonb)$q$,'22023',null,'catalog cannot claim entitlement');
select throws_ok($q$select public.store_ai_direct_catalog_snapshot(jsonb_set(pg_temp.direct_fixture('groq','fixture-model'),'{models,0,freeEligible}','true'))$q$,'22023',null,'model cannot claim entitlement');
select throws_ok($q$select public.store_ai_direct_catalog_snapshot(pg_temp.direct_fixture('gemini','https://elsewhere.test'))$q$,'22023',null,'wrong model identity rejected');
select lives_ok($q$select public.store_ai_direct_catalog_snapshot(pg_temp.direct_fixture('gemini','models/fixture'))$q$,'Gemini metadata stored');
select lives_ok($q$select public.store_ai_direct_catalog_snapshot(pg_temp.direct_fixture('groq','fixture-model'))$q$,'Groq metadata stored independently');
select is(public.read_ai_direct_catalog_snapshot('groq'),pg_temp.direct_fixture('groq','fixture-model'),'direct snapshot round trip');
select throws_ok($q$select public.store_ai_direct_catalog_snapshot(pg_temp.direct_fixture('groq','fixture-model'))$q$,'PT429',null,'per-provider refresh cooldown');
select is(public.read_ai_catalog_snapshot(),null::jsonb,'direct metadata does not pollute OpenRouter registry');
select is((public.read_ai_workspace_usage((select id from public.workspaces where created_by='a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2' and kind='personal'),'a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2',now()-interval '1 hour',now())->>'attempts')::bigint,0::bigint,'owner reads empty usage summary');
select throws_ok($q$select public.read_ai_workspace_usage((select id from public.workspaces where created_by='a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2' and kind='personal'),'a3a3a3a3-a3a3-43a3-83a3-a3a3a3a3a3a3',now()-interval '1 hour',now())$q$,'42501','usage access denied','other tenant cannot read usage');
select throws_ok($q$select public.read_ai_workspace_usage((select id from public.workspaces where created_by='a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2' and kind='personal'),'a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2',now()-interval '32 days',now())$q$,'22023','invalid usage range','unbounded usage scan refused');
reset role;
select * from finish();
rollback;

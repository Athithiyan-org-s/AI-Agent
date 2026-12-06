begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

select ok(not has_table_privilege('service_role','private.ai_gemini_project_attestations','insert'),'backend cannot fabricate project proof');
select ok(not has_table_privilege('service_role','private.ai_gemini_project_attestations','update'),'backend cannot renew billing proof');
select ok(not has_table_privilege('authenticated','private.ai_gemini_project_attestations','select'),'users cannot read project proof');
select ok(not has_function_privilege('authenticated','private.reserve_ai_gemini_execution(uuid,uuid,uuid,text,uuid,uuid)','execute'),'users cannot reserve via private helper');

insert into auth.users(id,email,raw_user_meta_data) values
 ('b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1','gemini-owner@example.test','{}'),
 ('b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2','gemini-other@example.test','{}');
insert into public.ai_free_accounts(id,provider_id)
values('b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3','gemini');
create temp table gemini_test_binding(id uuid primary key);
insert into gemini_test_binding select private.bind_ai_vault_credential(
 'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',vault.create_secret('synthetic-gemini-test-only'));
select ok(private.verify_ai_vault_credential('b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',
 (select id from gemini_test_binding),clock_timestamp(),clock_timestamp()+interval '1 hour'),'operator verifies fixture binding');
grant select on gemini_test_binding to service_role;
update public.ai_free_accounts set enabled=true,free_only_confirmed=true,no_payment_required=true,
 paid_overage_disabled=true,auto_topup_disabled=true,verified_at=now(),expires_at=now()+interval '1 hour',
 quota_start=now()-interval '1 minute',quota_end=now()+interval '1 hour',quota_limit=3
 where id='b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3';

create function pg_temp.direct_fixture(provider text,model text, stamp timestamptz default now()) returns jsonb language sql security invoker as $$
 select jsonb_build_object('providerId',provider,'discoveredAt',stamp,'totalDiscovered',1,
   'verifiedHostedFree',0,'zeroPriceCandidates',0,'models',jsonb_build_array(jsonb_build_object(
     'providerId',provider,'providerModelId',model,'displayName','Synthetic direct model',
     'discoveredAt',stamp,'evidenceUrl',case provider when 'gemini' then 'https://generativelanguage.googleapis.com/v1beta/models' when 'deepseek' then 'https://api.deepseek.com/models' else 'https://api.groq.com/openai/v1/models' end,
     'inputModalities','[]'::jsonb,'outputModalities','[]'::jsonb,'reportedMethods','[]'::jsonb,
     'contextWindow',null,'inputTokenLimit',null,'outputTokenLimit',128,'accessClass','unknown',
     'verificationStatus','unknown','commercialUse','unknown','paymentMethodRequired','unknown',
     'freeEligible',false,'catalogZeroPriceCandidate',false)))
$$;

create function pg_temp.gemini_scoped(n integer, ceiling bigint default 100, claim boolean default false,
 actor uuid default 'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1')
returns text language plpgsql security invoker as $$
declare
  r uuid:=('b4000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid;
  c uuid;
  w uuid;
begin
  select id into c from gemini_test_binding;
  select id into w from public.workspaces where created_by='b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1' and kind='personal';
  if claim then
    return public.claim_ai_scoped_execution(r,'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',c,'models/gemini-fixture',w,actor,ceiling);
  end if;
  return public.reserve_ai_scoped_execution(r,'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',c,'models/gemini-fixture',w,actor,ceiling);
end;
$$;
create function pg_temp.gemini_settle(n integer, cost text) returns text language sql security invoker as $$
 select public.transition_ai_free_execution(('b4000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
 'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',(select id from gemini_test_binding),'models/gemini-fixture',
 (select id from public.workspaces where created_by='b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1' and kind='personal'),
 'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1','settle',2,1,3,cost)
$$;

set local role service_role;
select lives_ok($q$select public.store_ai_direct_catalog_snapshot(jsonb_set(
 pg_temp.direct_fixture('gemini','models/gemini-fixture'),'{models,0,reportedMethods}','["generateContent"]'::jsonb))$q$,'Gemini catalog persisted with normalized identity');
select ok((select not zero_price_candidate from public.ai_model_registry where model_id='models/gemini-fixture'),'catalog identity does not grant zero pricing');
select is(pg_temp.gemini_scoped(1),'SCOPED_QUOTA_NOT_CONFIGURED','no default quota limits');
reset role;

insert into private.ai_scoped_quota_windows(scope_kind,scope_key,window_start,window_end,request_limit,token_limit)
values ('provider','gemini',now()-interval '1 minute',now()+interval '1 hour',3,500),
 ('model','gemini:models/gemini-fixture',now()-interval '1 minute',now()+interval '1 hour',3,300),
 ('user','b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',now()-interval '1 minute',now()+interval '1 hour',3,500);
insert into private.ai_scoped_quota_windows(scope_kind,scope_key,window_start,window_end,request_limit,token_limit)
select 'workspace',id::text,now()-interval '1 minute',now()+interval '1 hour',3,500
from public.workspaces where created_by='b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1' and kind='personal';
set local role service_role;
select is(pg_temp.gemini_scoped(1),'FREE_PROVIDER_NOT_VERIFIED','metadata plus account flags are insufficient');
reset role;

insert into private.ai_gemini_project_attestations(account_id,credential_id,project_number,billing_disabled,verified_at,expires_at)
values('b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',(select id from gemini_test_binding),
 '123456789012',false,clock_timestamp(),clock_timestamp()+interval '30 minutes');
set local role service_role;
select is(pg_temp.gemini_scoped(1),'FREE_PROVIDER_NOT_VERIFIED','billing-enabled project denied');
reset role;
update private.ai_gemini_project_attestations set billing_disabled=true
where account_id='b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3';
set local role service_role;
select is(pg_temp.gemini_scoped(1),'FREE_PROVIDER_NOT_VERIFIED','billing proof alone is not model entitlement');
insert into public.ai_model_free_evidence(account_id,model_id,access_class,enabled,callable_verified,
 pricing_zero,terms_approved,data_policy_approved,endpoint,evidence_url,verified_at,expires_at)
values('b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3','models/gemini-fixture','limited_free',true,true,true,true,true,
 'https://generativelanguage.googleapis.com/v1beta/models/gemini-fixture:streamGenerateContent?alt=sse',
 'https://ai.google.dev/gemini-api/docs/pricing',now(),now()+interval '1 hour');
select is(public.reserve_ai_free_execution('b4000000-0000-4000-8000-000000000099',
 'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',(select id from gemini_test_binding),'models/gemini-fixture',
 (select id from public.workspaces where created_by='b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1' and kind='personal'),
 'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1'),'FREE_PROVIDER_NOT_VERIFIED','Gemini cannot bypass scopes using legacy reserve');
select is(pg_temp.gemini_scoped(1,100,false,'b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2'),'FORBIDDEN','wrong tenant denied');
select is(pg_temp.gemini_scoped(1),'RESERVED','fresh project and model evidence use shared ledger');
select is(pg_temp.gemini_scoped(1),'ALREADY_RESERVED','same reservation is idempotent');
select is((select count(*) from private.ai_scoped_quota_charges),4::bigint,'one charge for each scope');
select is(pg_temp.gemini_scoped(1,101,true),'SCOPED_QUOTA_NOT_CONFIGURED','claim cannot change token ceiling');
reset role;

update private.ai_gemini_project_attestations set billing_disabled=false
where account_id='b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3';
set local role service_role;
select is(pg_temp.gemini_scoped(1,100,true),'FREE_PROVIDER_NOT_VERIFIED','claim rechecks revoked billing status');
reset role;
update private.ai_gemini_project_attestations set billing_disabled=true
where account_id='b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3';
set local role service_role;
select is(pg_temp.gemini_scoped(1,100,true),'CLAIMED','claim with fresh evidence and scopes');
select is(pg_temp.gemini_settle(1,'zero_reported'),'INVALID_REQUEST','Gemini cannot invent reported-zero cost');
select is(pg_temp.gemini_settle(1,'unknown'),'AMBIGUOUS','token counts with unknown cost remain ambiguous');
select is(pg_temp.gemini_scoped(2,201),'FREE_CAPACITY_EXHAUSTED','model token cap enforced');
select is(pg_temp.gemini_scoped(2),'RESERVED','second reservation accepted');
select is((select quota_used from public.ai_free_accounts where id='b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3'),2,'account and scope counters preserve denials');
reset role;
select ok(private.revoke_ai_vault_credential('b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',(select id from gemini_test_binding)),'operator revokes credential');
select is((select count(*) from private.ai_gemini_project_attestations),0::bigint,'credential revocation invalidates project proof');
set local role service_role;
select is(pg_temp.gemini_scoped(2,100,true),'FREE_PROVIDER_NOT_VERIFIED','revoked credential cannot claim reserved work');
reset role;
select * from finish();
rollback;

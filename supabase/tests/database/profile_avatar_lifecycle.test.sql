begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users(id,email,raw_user_meta_data) values
 ('81818181-8181-4181-8181-818181818181','avatar-owner@test.local','{}'),
 ('82828282-8282-4282-8282-828282828282','avatar-other@test.local','{}');

select ok(not has_table_privilege('authenticated','private.profile_avatar_lifecycle','select'),'ledger not readable by users');
select ok(not has_function_privilege('authenticated','public.claim_profile_avatar_cleanup()','execute'),'worker claim is service-only');
select ok(not has_function_privilege('anon','public.reserve_profile_avatar(text)','execute'),'anonymous cannot reserve');
select ok(not has_function_privilege('authenticated','private.finish_profile_avatar_cleanup_impl(text,boolean)','execute'),'users cannot bypass owner-only acknowledgement');
select ok(not (select prosecdef from pg_proc where oid='public.reserve_profile_avatar(text)'::regprocedure),'public wrapper is invoker');

set local role authenticated;
set local request.jwt.claims = '{"sub":"81818181-8181-4181-8181-818181818181","role":"authenticated","email":"avatar-owner@test.local"}';
select is(public.reserve_profile_avatar('82828282-8282-4282-8282-828282828282/91919191-9191-4191-8191-919191919191.png'),false,'cross-tenant reserve denied');
select is(public.reserve_profile_avatar('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),true,'own path reserved before upload');
select is(private.avatar_upload_allowed('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),true,'reserved path can be uploaded');
select is(private.avatar_delete_allowed('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),false,'unexpired staged object cannot be deleted');
select throws_ok($q$update public.profiles set avatar_path='81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png' where user_id='81818181-8181-4181-8181-818181818181'$q$,'42501',null,'cannot publish without storage object');
select is(public.retire_profile_avatar('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),true,'failed upload is retired');
select is(private.avatar_upload_allowed('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),false,'retired path cannot be uploaded');
select is(public.finish_own_profile_avatar_cleanup('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),true,'acknowledge absent storage');
select is(public.reserve_profile_avatar('81818181-8181-4181-8181-818181818181/91919191-9191-4191-8191-919191919191.png'),false,'cleaned path cannot be reused');
select is(public.reserve_profile_avatar('81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg'),true,'reserve crash fixture');

set local request.jwt.claims = '{"sub":"82828282-8282-4282-8282-828282828282","role":"authenticated","email":"avatar-other@test.local"}';
select is(public.retire_profile_avatar('81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg'),false,'other user cannot retire stage');
reset role;
-- Simulate elapsed time in this rolled-back transaction, not real Storage writes.
update private.profile_avatar_lifecycle set expires_at=now()-interval '1 minute'
  where path='81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg';
set local role service_role;
select is(public.claim_profile_avatar_cleanup(),array['81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg']::text[],'worker recovers expired reservation');
select is(public.claim_profile_avatar_cleanup(),array[]::text[],'retry deadline prevents duplicate immediate claim');
select is(public.finish_profile_avatar_cleanup_job('81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg'),true,'worker acknowledges confirmed absence');
reset role;
select is((select state from private.profile_avatar_lifecycle where path='81818181-8181-4181-8181-818181818181/92929292-9292-4292-8292-929292929292.jpg'),'cleaned','durable tombstone retained');
select * from finish();
rollback;

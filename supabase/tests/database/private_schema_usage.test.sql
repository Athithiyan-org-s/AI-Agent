begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select ok(has_schema_privilege('authenticated','private','usage'),
  'authenticated can resolve existing authorized private helpers');
select ok(not has_schema_privilege('authenticated','private','create'),
  'authenticated cannot create objects in private');
select ok(not has_schema_privilege('anon','private','usage'),
  'anonymous cannot resolve private helpers');
select ok(not has_schema_privilege('anon','private','create'),
  'anonymous cannot create objects in private');
select ok(has_schema_privilege('service_role','private','usage'),
  'service worker retains private schema usage');
select ok(has_function_privilege('authenticated','private.create_organization_workspace_impl(text,text,text)','execute'),
  'organization helper retains its original authenticated grant');
select ok(has_function_privilege('authenticated','private.accept_workspace_invitation_impl(text)','execute'),
  'invitation helper retains its original authenticated grant');

-- The optional legacy accessors are absent on a normal clean install.
-- On the historical rehearsal both exist; verify grants without calling
-- either accessor or reading any Vault contents.
select ok(not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','private') and p.proname='get_deepseek_api_key'
    and (has_function_privilege('authenticated',p.oid,'execute')
      or has_function_privilege('anon',p.oid,'execute'))
), 'no legacy credential accessor is executable by a client role');
select ok(not exists (
  select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','private') and p.proname='get_deepseek_api_key'
    and not has_function_privilege('service_role',p.oid,'execute')
), 'legacy credential accessors retain service-only execution if present');
select ok(not has_table_privilege('authenticated','private.profile_avatar_lifecycle','select,insert,update,delete'),
  'private avatar lifecycle is not granted to clients');
select ok(not has_function_privilege('authenticated','public.claim_profile_avatar_cleanup()','execute'),
  'cleanup claim remains service-only');
select ok(not has_function_privilege('anon','public.create_organization_workspace(text,text,text)','execute'),
  'anonymous still cannot invoke organization creation');

select * from finish();
rollback;

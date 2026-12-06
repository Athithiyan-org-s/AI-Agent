-- The hosted legacy Vault migration removed the foundation's private-schema
-- USAGE grant. Restore only the schema name resolution required by existing
-- invoker wrappers and RLS helpers, without granting any object privileges.
-- The private schema remains excluded from the Data API.

do $$
declare
  v_function oid;
begin
  -- A hosted installation can have legacy credential accessors; a clean
  -- installation does not. Fail closed if either accessor is client-callable.
  for v_function in
    select p.oid
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private')
      and p.proname = 'get_deepseek_api_key'
  loop
    if has_function_privilege('anon', v_function, 'EXECUTE')
       or has_function_privilege('authenticated', v_function, 'EXECUTE') then
      raise exception 'legacy credential accessor grants must be reviewed before restoring schema usage'
        using errcode = '42501';
    end if;
  end loop;
end;
$$;

revoke all on schema private from public, anon;
revoke create on schema private from authenticated;
grant usage on schema private to authenticated;

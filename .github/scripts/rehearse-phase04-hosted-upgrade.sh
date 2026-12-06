#!/usr/bin/env bash
set -euo pipefail
umask 077

# This historical rehearsal is intentionally not a production rollout script.
# It never links a project, uses hosted credentials, or mutates source migrations.
if [[ "${RUNNER_ENVIRONMENT:-}" != github-hosted ||
      "${GITHUB_ACTIONS:-}" != true ||
      "${GITHUB_REPOSITORY:-}" != Athithiyan-org-s/AI-Agent ]]; then
  echo '::error::Rehearsal requires the repository disposable GitHub-hosted VM.' >&2
  exit 1
fi
unset SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD SUPABASE_PROJECT_ID
root="$(git rev-parse --show-toplevel)"
[[ "$root" == "$GITHUB_WORKSPACE" ]]
source_dir="$root/supabase/migrations"
work="$(mktemp -d "$RUNNER_TEMP/phase04-upgrade.XXXXXX")"
project=ai-agent-phase04-upgrade-rehearsal
db_container="supabase_db_$project"
started=0
cleanup() {
  local status=$?
  trap - EXIT
  if [[ "$started" == 1 ]]; then
    (cd "$work"; bash "$root/.github/scripts/stop-ci-supabase.sh") || status=1
  fi
  rm -rf -- "$work"
  exit "$status"
}
trap cleanup EXIT

mkdir -p "$work/supabase/migrations"
sed 's/^project_id = "ai-agent-platform"$/project_id = "ai-agent-phase04-upgrade-rehearsal"/' \
  "$root/supabase/config.toml" > "$work/supabase/config.toml"
grep -qx 'project_id = "ai-agent-phase04-upgrade-rehearsal"' "$work/supabase/config.toml"
printf '%s\n' '-- No customer data or credentials. Fixtures are provisioned locally.' > "$work/supabase/seed.sql"
cp -R "$root/supabase/tests" "$work/supabase/tests"

# Verified SQL identity mapping from the read-only hosted audit on 2026-12-06.
# Preserve the observed hosted chronological order, including migration 004.
mapping=(
  20261128000100:20261128090539
  20261128000200:20261128090547
  20261128000300:20261128090551
  20261128000400:20261128093019
  20261128000500:20261128090615
  20261128000600:20261128090717
  20261128000700:20261128091046
  20261128000800:20261128091323
  20261128000900:20261128093220
  20261128001000:20261128093521
  20261128001100:20261128094131
  20261128001200:20261128094808
  20261128001300:20261128095232
  20261128001400:20261128100327
)
for pair in "${mapping[@]}"; do
  src_version="${pair%%:*}"
  hosted_version="${pair##*:}"
  files=("$source_dir/$src_version"_*.sql)
  [[ "${#files[@]}" == 1 && -f "${files[0]}" ]]
  name="$(basename "${files[0]}")"
  cp "${files[0]}" "$work/supabase/migrations/${hosted_version}_${name}"
done

# Secret-free legacy definitions from PR #27, matched to both hosted SQL
# records after comment/whitespace normalization. Rehearsal fixtures only:
# no real Vault entries, secret values, provider requests or execution.
for name in 20261202160427_deepseek_vault_secret.sql 20261202162929_deepseek_vault_case_insensitive_lookup.sql; do
  cp "$root/.github/fixtures/phase04-hosted-rehearsal/$name" "$work/supabase/migrations/$name"
done
cd "$work"
[[ ! -e supabase/.temp/project-ref ]]
supabase --version
supabase migration up --help > "$work/migration-help"
supabase db push --help > "$work/push-help"
grep -q -- '--local' "$work/migration-help"
grep -q -- '--local' "$work/push-help"
grep -q -- '--dry-run' "$work/push-help"

# A unique project name avoids unrelated local stacks. No linked project exists.
if docker inspect "$db_container" >/dev/null 2>&1; then
  echo '::error::Rehearsal container already exists; refusing to reuse it.' >&2
  exit 1
fi
started=1
if ! supabase start -x studio,mailpit,edge-runtime,imgproxy > "$work/start.log" 2>&1; then
  echo '::error::Historical foundation replay failed; inspect migration order on a disposable stack.' >&2
  exit 1
fi
psql_local() {
  docker exec -i "$db_container" psql -X -q -U postgres -d postgres -v ON_ERROR_STOP=1 "$@"
}
history_versions() {
  psql_local -Atc 'select version from supabase_migrations.schema_migrations order by version'
}
find supabase/migrations -maxdepth 1 -type f -name '*.sql' -printf '%f\n' |
  cut -d_ -f1 | sort > "$work/expected-baseline"
history_versions > "$work/baseline-versions"
[[ "$(wc -l < "$work/baseline-versions")" == 16 ]]
diff -u "$work/expected-baseline" "$work/baseline-versions"
# Reproduce the actual hosted grant regression, not just a missing version ID.
[[ "$(psql_local -Atc "select has_schema_privilege('authenticated','private','usage')")" == f ]]
[[ "$(psql_local -Atc "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.proname='get_deepseek_api_key' and has_function_privilege('service_role',p.oid,'execute') and not has_function_privilege('authenticated',p.oid,'execute') and not has_function_privilege('anon',p.oid,'execute')")" == 2 ]]
echo 'Legacy private schema regression reproduced; both credential accessor grants remain service-only.'

# Provision disposable confirmed identities and a REAL avatar before upgrade.
supabase status -o env > "$work/local.env"
source "$work/local.env"
api="${API_URL:-}"
anon="${ANON_KEY:-}"
service="${SERVICE_ROLE_KEY:-}"
case "$api" in
  http://127.0.0.1:55433|http://localhost:55433) ;;
  *) echo '::error::Unexpected nonlocal Supabase API.' >&2; exit 1 ;;
esac
[[ -n "$anon" && -n "$service" ]]
printf '::add-mask::%s\n' "$anon" "$service"
password="$(openssl rand -hex 24)"
printf '::add-mask::%s\n' "$password"
create_user() {
  curl --fail --silent --show-error --max-time 30 "$api/auth/v1/admin/users" \
    -H "apikey: $service" -H "Authorization: Bearer $service" \
    -H 'Content-Type: application/json' \
    --data "$(jq -n --arg email "$1" --arg password "$password" \
      '{email:$email,password:$password,email_confirm:true,user_metadata:{display_name:"Upgrade fixture"}}')"
}
owner_email=upgrade-owner@example.test
member_email=upgrade-member@example.test
create_user "$owner_email" > "$work/owner.json"
create_user "$member_email" > "$work/member.json"
owner="$(jq -er .id "$work/owner.json")"
member="$(jq -er .id "$work/member.json")"
[[ "$owner" =~ ^[0-9a-f-]{36}$ && "$member" =~ ^[0-9a-f-]{36}$ && "$owner" != "$member" ]]
curl --fail --silent --show-error --max-time 30 "$api/auth/v1/token?grant_type=password" \
  -H "apikey: $anon" -H 'Content-Type: application/json' \
  --data "$(jq -n --arg email "$owner_email" --arg password "$password" '{email:$email,password:$password}')" \
  > "$work/session.json"
token="$(jq -er .access_token "$work/session.json")"
printf '::add-mask::%s\n' "$token"

# An actual authenticated invoker call must fail specifically at schema
# resolution before repair. No changes can succeed at this checkpoint.
org_rpc() {
  curl --silent --show-error --max-time 30 \
    -o "$work/org-rpc.json" -w '%{http_code}' \
    -X POST "$api/rest/v1/rpc/create_organization_workspace" \
    -H "apikey: $anon" -H "Authorization: Bearer $token" \
    -H 'Content-Type: application/json' \
    --data '{"p_organization_name":"Permission repair test","p_slug":"permission-repair-test","p_workspace_name":"Permission repair workspace"}'
}
[[ "$(org_rpc)" == 403 ]]
jq -e '.code == "42501" and (.message | contains("schema private"))' "$work/org-rpc.json" >/dev/null
echo 'Authenticated organization RPC fails with private schema permission denied before repair.'

avatar="$owner/93939393-9393-4939-8393-939393939393.png"
printf '%s' 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=' |
  base64 --decode > "$work/avatar.png"
curl --fail --silent --show-error --max-time 30 \
  -X POST "$api/storage/v1/object/profile-avatars/$avatar" \
  -H "apikey: $anon" -H "Authorization: Bearer $token" \
  -H 'Content-Type: image/png' -H 'x-upsert: false' \
  --data-binary "@$work/avatar.png" > /dev/null
curl --fail --silent --show-error --max-time 30 \
  -X PATCH "$api/rest/v1/profiles?user_id=eq.$owner" \
  -H "apikey: $anon" -H "Authorization: Bearer $token" \
  -H 'Content-Type: application/json' -H 'Prefer: return=representation' \
  --data "$(jq -n --arg path "$avatar" '{avatar_path:$path,display_name:"Existing owner"}')" \
  > "$work/profile.json"
jq -e --arg path "$avatar" 'length == 1 and .[0].avatar_path == $path' "$work/profile.json" >/dev/null

# Seed representative organization, membership and invitation data on the old schema.
# The existing provisioning and audit triggers still run; no production dump is used.
psql_local -v owner="$owner" -v member="$member" <<'SQL'
begin;
insert into public.organizations(id,name,slug,created_by)
values('91919191-9191-4191-8191-919191919191','Upgrade fixture','upgrade-fixture',:'owner'::uuid);
insert into public.workspaces(id,organization_id,name,kind,created_by)
values('92929292-9292-4292-8292-929292929292','91919191-9191-4191-8191-919191919191',
  'Existing workspace','organization',:'owner'::uuid);
insert into public.workspace_members(workspace_id,user_id,role,status,joined_at)
values('92929292-9292-4292-8292-929292929292',:'member'::uuid,'viewer','active',now());
insert into public.invitations(workspace_id,invited_email,role,token_hash,expires_at,invited_by)
values('92929292-9292-4292-8292-929292929292','upgrade-invited@example.test','member',
  encode(extensions.digest('synthetic-upgrade-fixture-only-token','sha256'),'hex'),
  now()+interval '1 day',:'owner'::uuid);
commit;
SQL
snapshot_data() {
  # Compare counts and fingerprints, never export actual row contents.
  psql_local -At <<'SQL'
select 'users',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from auth.users t
union all select 'profiles',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.user_id)::text,'[]')) from public.profiles t
union all select 'organizations',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from public.organizations t
union all select 'workspaces',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from public.workspaces t
union all select 'members',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from public.workspace_members t
union all select 'invitations',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from public.invitations t
union all select 'audit',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from public.audit_events t
union all select 'storage',count(*),md5(coalesce(jsonb_agg(to_jsonb(t) order by t.id)::text,'[]')) from storage.objects t where bucket_id='profile-avatars'
order by 1;
SQL
}
snapshot_data > "$work/before"
psql_local -Atc "select version,md5(to_jsonb(m)::text) from supabase_migrations.schema_migrations m order by version" > "$work/history-before"

pending=(
  20261205163000_invitation_existing_membership_conflict.sql
  20261205165445_phase06_provider_registry.sql
  20261206050149_durable_profile_avatar_lifecycle.sql
  20261206061742_restore_private_schema_usage.sql
)
for name in "${pending[@]}"; do
  cp "$source_dir/$name" supabase/migrations/
done
printf '%s\n' "${pending[@]}" | sort > "$work/expected-pending"
if ! supabase db push --local --dry-run > "$work/dry-run" 2>&1; then
  echo '::error::Local migration dry-run failed.' >&2
  exit 1
fi
grep -Eo '[0-9]{14}_[a-z0-9_]+\.sql' "$work/dry-run" | sort -u > "$work/actual-pending"
diff -u "$work/expected-pending" "$work/actual-pending"
echo 'Dry-run verified: exactly the four pending migration filenames.'
if ! supabase migration up --local > "$work/upgrade.log" 2>&1; then
  echo '::error::Local incremental upgrade failed.' >&2
  exit 1
fi
history_versions > "$work/final-versions"
{ cat "$work/expected-baseline"; printf '%s\n' "${pending[@]}" | cut -d_ -f1; } |
  sort > "$work/expected-final"
diff -u "$work/expected-final" "$work/final-versions"
psql_local -Atc "select version,md5(to_jsonb(m)::text) from supabase_migrations.schema_migrations m where version < '20261205163000' order by version" > "$work/history-after"
diff -u "$work/history-before" "$work/history-after"
snapshot_data > "$work/after"
diff -u "$work/before" "$work/after"
echo 'All eight synthetic data groups and all 16 baseline history rows preserved.'

# Verify old avatar bytes can still be downloaded under the new Storage policies.
curl --fail --silent --show-error --max-time 30 \
  "$api/storage/v1/object/authenticated/profile-avatars/$avatar" \
  -H "apikey: $anon" -H "Authorization: Bearer $token" > "$work/avatar-after.png"
cmp "$work/avatar.png" "$work/avatar-after.png"
echo 'Existing avatar bytes preserved and readable after upgrade.'

# Prove the same authenticated REST call now succeeds, after comparing
# original data/history fingerprints. The extra synthetic organization is
# intentionally created after the preservation assertions.
[[ "$(psql_local -Atc "select has_schema_privilege('authenticated','private','usage') and not has_schema_privilege('authenticated','private','create') and not has_schema_privilege('anon','private','usage')")" == t ]]
[[ "$(org_rpc)" == 200 ]]
jq -e 'type == "string" and test("^[0-9a-f-]{36}$")' "$work/org-rpc.json" >/dev/null
echo 'Authenticated organization RPC succeeds after the schema usage correction.'

# Confirm both credential accessors are still denied to client roles. Do not
# call the service-role credential lookup or query decrypted Vault contents.
[[ "$(psql_local -Atc "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in ('public','private') and p.proname='get_deepseek_api_key' and has_function_privilege('service_role',p.oid,'execute') and not has_function_privilege('authenticated',p.oid,'execute') and not has_function_privilege('anon',p.oid,'execute')")" == 2 ]]
echo 'Both legacy credential accessors retain service-only execution after repair.'

supabase db lint --local --schema public,private
supabase test db
echo 'Historical migration-ID rehearsal and incremental security tests passed.'
echo 'Actual hosted history changes, schema catalog parity, and rollout remain unverified.'

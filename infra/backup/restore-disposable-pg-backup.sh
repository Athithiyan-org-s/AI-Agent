#!/usr/bin/env bash
# Explicit local recovery rehearsal only. Never creates or cleans a database.
set -euo pipefail
umask 077
if [[ $# != 8 ]]; then
  printf '%s\n' "Usage: $0 <encrypted-dump> <approved-sha256> <age-identity-file> <private-temp-root> <local-port> <restore-user> <disposable-database> <exact-confirmation>" >&2
  exit 2
fi
archive="$1"; expected="$2"; identity="$3"; root="$4"
port="$5"; user="$6"; database="$7"; confirmation="$8"
[[ -f "$archive" && ! -L "$archive" ]]
[[ "$expected" =~ ^[a-f0-9]{64}$ ]]
[[ -f "$identity" && ! -L "$identity" && -r "$identity" ]]
[[ -d "$root" && ! -L "$root" ]]
[[ "$port" =~ ^[0-9]{1,5}$ ]]
(( 10#$port >= 1024 && 10#$port <= 65535 ))
[[ "$user" =~ ^[A-Za-z_][A-Za-z0-9_]{0,62}$ ]]
[[ "$database" =~ ^thinkframe_restore_[a-z0-9_]{8,40}$ ]]
[[ "$confirmation" == "RESTORE-127.0.0.1:$port/$database" ]]
: "${PGPASSFILE:?Use an operator-owned local libpq password file}"
[[ -f "$PGPASSFILE" && ! -L "$PGPASSFILE" && -r "$PGPASSFILE" ]]
# Do not inherit service aliases, remote host overrides, libpq options,
# connection-string defaults or a password from the environment.
unset PGSERVICE PGSERVICEFILE PGHOST PGHOSTADDR PGPORT PGDATABASE PGUSER PGPASSWORD PGOPTIONS
export PGCONNECT_TIMEOUT=5 PGAPPNAME=thinkframe-disposable-restore
# Refuse a file or temporary root accessible by group/other identities.
for path in "$identity" "$PGPASSFILE" "$root"; do
  permissions="$(stat -c '%a' -- "$path")"
  [[ "$permissions" =~ ^[0-7]{3,4}$ ]]
  (( (8#$permissions & 077) == 0 ))
done
for executable in psql pg_restore age sha256sum; do command -v "$executable" >/dev/null; done
scratch="$(mktemp -d "$root/.restore.XXXXXXXX")"
trap 'rm -rf -- "$scratch"' EXIT
# Hash the private immutable copy before decrypting, not a mutable pathname.
cp -- "$archive" "$scratch/archive.age"
actual="$(sha256sum -- "$scratch/archive.age")"
[[ "${actual%% *}" == "$expected" ]]
age --decrypt --identity "$identity" --output "$scratch/archive.dump" "$scratch/archive.age"
[[ -s "$scratch/archive.dump" ]]
# Fail closed on a non-custom archive or an archive that cannot be parsed.
pg_restore --list "$scratch/archive.dump" > "$scratch/toc"
[[ -s "$scratch/toc" ]]
connection=(--host=127.0.0.1 "--port=$port" "--username=$user" "--dbname=$database" --no-password)
# A separately provisioned, exclusive, empty database is mandatory. Roles and
# extension binaries may be installed at cluster level, but no app data.
# The operator must prevent concurrent clients between this check and restore.
target="$(psql "${connection[@]}" -X -A -t -v ON_ERROR_STOP=1 -c "
select case when current_database() = '$database'
  and not exists (
    select 1 from pg_namespace where nspname not in ('public','pg_catalog','information_schema','pg_toast')
      and nspname not like 'pg_temp_%' and nspname not like 'pg_toast_temp_%'
  )
  and not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relkind in ('r','p','v','m','S','f')
  )
  and not exists (select 1 from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid())
  then 'EMPTY_DISPOSABLE' else 'REFUSE' end")"
[[ "$target" == "EMPTY_DISPOSABLE" ]]
# No --clean, --create, --disable-triggers, remote DSN, or automatic retry.
# Restore in one transaction; original ownership/grants are deliberately not
# installed in this rehearsal. This is not a production recovery command.
pg_restore "${connection[@]}" --single-transaction --exit-on-error --no-owner --no-privileges "$scratch/archive.dump"
printf '%s\n' "Logical restore completed into the explicitly selected disposable database. Do not activate this database as production."

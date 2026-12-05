#!/usr/bin/env bash
set -euo pipefail

# Temporary validation only. The eventual committed migration filename must
# come from the CLI, not a manually chosen timestamp. Never link a project.
if [[ "${RUNNER_ENVIRONMENT:-}" != github-hosted ]]; then
  echo 'Refusing registry migration generation outside a hosted CI runner.' >&2
  exit 1
fi

supabase migration new --help >/dev/null
shopt -s nullglob
existing=(supabase/migrations/*_phase06_provider_registry.sql)
if (( ${#existing[@]} != 0 )); then
  echo 'Registry migration already exists; retire the temporary draft step.' >&2
  exit 1
fi

supabase migration new phase06_provider_registry
generated=(supabase/migrations/*_phase06_provider_registry.sql)
if (( ${#generated[@]} != 1 )); then
  echo 'Unexpected generated migration path.' >&2
  exit 1
fi
for migration in supabase/migrations/*.sql; do
  if [[ "$migration" != "${generated[0]}" && "$migration" > "${generated[0]}" ]]; then
    echo 'Generated migration would precede an existing migration.' >&2
    exit 1
  fi
done
cp supabase/schema-drafts/phase06-provider-registry.sql "${generated[0]}"
printf 'CLI-generated migration: %s\n' "${generated[0]}"

#!/usr/bin/env bash
set -euo pipefail

script="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/stop-ci-supabase.sh"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
export PATH="$tmp:$PATH" CALL_LOG="$tmp/calls"
cat > "$tmp/supabase" <<'MOCK'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$CALL_LOG"
exit "${MOCK_EXIT:-0}"
MOCK
chmod +x "$tmp/supabase"

RUNNER_ENVIRONMENT=github-hosted bash "$script"
test "$(cat "$CALL_LOG")" = 'stop --no-backup'
: > "$CALL_LOG"
if RUNNER_ENVIRONMENT=self-hosted bash "$script"; then
  echo 'Expected self-hosted cleanup refusal' >&2
  exit 1
fi
test ! -s "$CALL_LOG"
if env -u RUNNER_ENVIRONMENT bash "$script"; then
  echo 'Expected missing runner environment refusal' >&2
  exit 1
fi
test ! -s "$CALL_LOG"
if RUNNER_ENVIRONMENT=github-hosted MOCK_EXIT=1 bash "$script"; then
  echo 'Expected cleanup failure to propagate' >&2
  exit 1
fi
test "$(cat "$CALL_LOG")" = 'stop --no-backup'
echo 'Supabase cleanup guard, scoped command, and error propagation passed.'

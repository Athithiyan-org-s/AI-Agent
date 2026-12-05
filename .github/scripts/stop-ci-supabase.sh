#!/usr/bin/env bash
set -euo pipefail

# This command is safe only on a disposable CI VM. Never stop a shared stack.
if [[ "${RUNNER_ENVIRONMENT:-}" != github-hosted ]]; then
  echo '::error::Refusing Supabase cleanup outside a GitHub-hosted runner.' >&2
  exit 1
fi

# Supabase resolves the local project from the checked-out working directory.
# Do not use --all or prune unrelated Docker resources.
if ! timeout --kill-after=10s 120s supabase stop --no-backup >/dev/null 2>&1; then
  echo '::error::Disposable Supabase cleanup failed or timed out.' >&2
  exit 1
fi

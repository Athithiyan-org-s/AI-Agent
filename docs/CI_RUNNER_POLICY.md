# CI runner trust policy

Status: Proposed implementation for issue #32; runtime and repository settings
verification pending. This does not approve a production release or change
Phase 04/05 acceptance status.

## Runner and permission matrix

| Workflow                   | Runner                                     | GitHub token permissions | Secrets / checkout                                                 |
| -------------------------- | ------------------------------------------ | ------------------------ | ------------------------------------------------------------------ |
| Application CI             | Standard hosted Ubuntu 24.04 X64 and ARM64 | Contents read            | Synthetic local Supabase only; checkout credentials not persisted  |
| Supabase Database CI       | Standard hosted Ubuntu 24.04 X64           | Contents read            | Disposable local database only; checkout credentials not persisted |
| Hosted Runner Verification | Standard hosted Ubuntu 24.04 X64 and ARM64 | Contents read            | No deployment secrets; checkout credentials not persisted          |
| CI Guardian                | Standard hosted Ubuntu 24.04 X64           | None                     | No checkout, artifacts, or automatic reruns                        |

Pull requests, including fork contributions, are untrusted. Use only
GitHub-hosted runners for public repository checks. Do not use
`pull_request_target` to execute contributor code. Do not attach production
secrets, protected deployment environments, or persistent host resources to
these jobs. Maintain the repository's required fork approval policy. Manual
workflow dispatch does not grant permission to run on a persistent host.

Application and database checks retain their existing names and job IDs.
The runner smoke workflow is renamed to reflect the hosted runner class.
The PR targets include Develop, main and the existing foundation branch;
push checks include Develop, main and feature/fix branches. This incorporates
the branch-filter intent of PR #30 and PR #25 without modifying their branches.
PR #31 owns the existing formatting and test syntax corrections.

## Owner-controlled settings gate

Workflow source changes alone are not a complete trust boundary: a contributor
can propose modified workflow YAML. Before allowing public PR execution, an
authorized administrator must remove this public repository's access to
persistent self-hosted runners (including any inherited organization runner
groups), or establish a separately approved, disposable isolated runner
boundary. Review fork workflow approval policy and read-only default token
permissions. Review any required checks that reference the renamed runner smoke
workflow. Do not disclose private runner details in a public issue.

No runner registration, repository permissions, branch protection, secrets,
production deployments, or hosted Supabase settings are modified by this PR.
If GitHub-hosted execution is unavailable, fail closed; do not silently fall
back to a persistent runner.

## Verification and recovery

Use a controlled synthetic PR to verify runner environment, architecture,
read-only permissions and complete Application / Database CI on the proposed
head. Review the settings gate privately. CI Guardian is advisory only:
it does not download untrusted artifacts or use an Actions write token.
Investigate failures; manually retry only confirmed transient infrastructure
failures, at most two additional attempts. Fix deterministic failures instead.

Related: #32, #33, #3, PR #25, PR #30, PR #31.

## Disposable Supabase lifecycle (issue #33)

Each application X64 and database job runs on its own standard GitHub-hosted
VM and Docker daemon. The common project ID and ports in
`supabase/config.toml` are safe only because the jobs do not share hosts.
Both workflows check the hosted runner environment before starting Supabase.
No repository-wide concurrency group is needed to serialize independent VMs;
no in-progress run is cancelled to avoid a port collision.

Both workflows run a cleanup-policy regression test before startup, and run
`.github/scripts/stop-ci-supabase.sh` after any attempted startup, including
failure or cancellation when GitHub still allows cleanup. The helper rejects
non-hosted runners, uses the current local project, stops without backup,
has a bounded timeout and propagates failure. It never stops all projects or
prunes Docker globally. Hosted VM disposal is the final boundary if GitHub
terminates the job before cleanup can run. No hosted Supabase project is
linked or modified.

Verification command (no Docker or real Supabase needed):

```bash
bash .github/scripts/test-stop-ci-supabase.sh
```

The mocked tests verify command scope, refusal on self-hosted or unknown
environments, and cleanup failure propagation. They do not prove actual
container removal or cancellation recovery. Confirm simultaneous hosted
Application/Database CI runs, cleanup after a controlled failure and a clean
subsequent run before closing #33. Use disposable synthetic data only.

CI Guardian remains advisory rather than attempting to infer transient
failures from a generic failure conclusion. Maintainers must classify
infrastructure failures and respect the documented three-attempt limit.

Phase 04 and Phase 05 acceptance remain partial; exact-head green checks and
the owner settings gate above remain outstanding.

## Integration of CI repairs

The integration branch is based on the exact source and test repair head of
PR #31 (`b412418e86c735343ace4a31b1e1af4a0308bae4`). It retains the hosted
runner policy from #39 and the lifecycle controls from #40
(`c41dc21c6cbafb59967e0e063bc1b55ebf493dcd`). PR #30's Develop and feature/fix
trigger coverage is included; PR #25's runner isolation intent is preserved.
Its unrelated application changes remain in the original draft PR.

Use native Ubuntu 24.04 browser dependencies rather than the self-hosted
Ubuntu 26.04 platform override from #31. Application migration replay failure
produces a bounded generic diagnostic instead of printing raw debug or
unrelated Docker logs. Both workflows use job-isolated hosted VMs rather
than repository-wide locking; do not cancel active runs to serialize them.
The original branches and PRs remain unchanged.

Acceptance requires exact-head Application CI (format, lint, typecheck, unit
tests, build and authenticated/responsive/accessibility E2E), Database CI
(migration replay, lint, pgTAP, generated types and typecheck), hosted runner
smoke checks and cleanup evidence. Do not mark phases or issues complete until
the applicable runtime and owner-controlled settings gates are verified.

## Readiness and browser acceptance follow-up

`/api/ready` now proposes a bounded, uncached read of the Supabase Data API
OpenAPI endpoint, using the configured public key and no tenant-row access.
Missing/invalid configuration, a failed response, timeout or network failure
returns HTTP 503 with a stable error and request ID. `/api/health` remains
independent. This probe verifies Data API reachability, not a tenant query or
full Auth/SMTP or database transaction health. Verify the endpoint against the
disposable CI stack before acceptance. Issue #34 remains open until verified.

The browser runner uses the production Next.js build in CI and a pinned local
axe-core dependency. No external accessibility script is fetched by the test.

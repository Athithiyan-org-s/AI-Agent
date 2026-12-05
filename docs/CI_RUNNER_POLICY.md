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

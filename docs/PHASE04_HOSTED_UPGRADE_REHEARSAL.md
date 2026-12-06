# Phase 04 hosted upgrade rehearsal

Status: merged foundation verified; isolated rehearsal pending CI.

## Verified baseline

Develop `e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd` is the exact tested tree of merged PR #53.
Post-merge Application CI [47615040024](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615040024),
Database CI [47615039966](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615039966),
and Python Core CI [47615039963](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615039963)
all passed. Stage 5 is complete. Stage 6 is not.

The [read-only hosted audit](https://github.com/Athithiyan-org-s/AI-Agent/issues/4#issuecomment-7452610069)
established exact SQL text parity (after newline/trailing whitespace
normalization) for 14 foundation migrations, with differing hosted version
identifiers. Migration 004 was applied after 008 on hosted. Two legacy
DeepSeek migration records have differing SQL; the three newer repository
migrations are absent. No hosted writes were made.

## Rehearsal scope

The dedicated GitHub-hosted workflow creates a uniquely named local
Supabase stack in a temporary directory. It copies the 14 verified
foundation SQL files using the observed hosted versions and order. The
two legacy versions 20261202160427 and 20261202162929 are represented by
explicit **rehearsal-only no-op markers**, not hosted definitions.

The script creates two synthetic confirmed Auth accounts, an organization
and workspace, membership, pending invitation and a real private avatar
using the old schema. It fingerprints eight data groups and the sixteen
baseline history rows, verifies a local dry-run contains exactly the three
pending migration filenames, and runs an incremental local migration up
without resetting the fixture database. It checks preservation of all
baseline data and history, downloads and compares the pre-existing avatar,
then runs the existing database lint and pgTAP security tests.

The three pending files are the invitation-conflict fix, the already-merged
provider registry and durable avatar lifecycle. The registry is included
only to reproduce the merged migration set; no inference or provider
activation is part of this rehearsal. The workflow has no hosting
credentials, uses only explicit local CLI flags, and refuses a non-loopback
Storage/Auth destination. A cleanup trap stops only the uniquely named
disposable stack. Source migrations, legacy branches and Python branches
remain unchanged.

## Non-claims and remaining rollout gates

This is a historical version-ID and incremental-upgrade regression
rehearsal, not a production migration bundle. Never copy its temporary
migration files or marker SQL to the hosted project. It cannot establish
parity of legacy DeepSeek function bodies, Vault state, hosted catalog,
Auth settings, real data, or actual rollout behavior. The legacy records
must be reconciled separately using secret-free reviewed definitions.
Revalidate the read-only audit, recoverable backups and exact approved
migration set before any hosted action. Use the reviewed coordinated
application and Storage-policy rollout; the old application cannot upload
after the new reservation policies, and the new application cannot upload
before the reservation RPC exists.

Live HTTPS deployment, real SMTP/Resend delivery, hosted cleanup
scheduling and manual accessibility acceptance remain open under issues
#3 and #4. No paid branch, production history repair, hosted SQL mutation,
deployment, real email or merge is authorized. Do not mark either phase
complete based on this rehearsal.

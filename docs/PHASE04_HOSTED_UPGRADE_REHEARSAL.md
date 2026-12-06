# Phase 04 hosted upgrade rehearsal

Status: first rehearsal verified; full legacy SQL and permission-correction rehearsal pending CI.

## Verified baseline

Develop `e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd` is the exact tested tree of merged PR #53.
Post-merge Application CI [47615040024](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615040024),
Database CI [47615039966](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615039966),
and Python Core CI [47615039963](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47615039963)
all passed. Stage 5 is complete. Stage 6 is not.

The [read-only hosted audit](https://github.com/Athithiyan-org-s/AI-Agent/issues/4#issuecomment-7452610069)
established exact SQL text parity (after newline/trailing whitespace
normalization) for 14 foundation migrations, with differing hosted version
identifiers. Migration 004 was applied after 008 on hosted. The two legacy
DeepSeek records differ in raw recorded text, but match the reviewed PR #27
SQL after comment/whitespace normalization. Both active function bodies
match after whitespace normalization. The original three newer repository
migrations are absent from hosted history. No hosted writes were made.

## Rehearsal scope

The dedicated GitHub-hosted workflow creates a uniquely named local
Supabase stack in a temporary directory. It copies the 14 verified
foundation SQL files using the observed hosted versions and order. The
two legacy versions 20261202160427 and 20261202162929 now replay the
reviewed secret-free SQL files from PR #27 as rehearsal-only fixtures.
They are not added to the normal migration directory and no secret values
are provisioned.

The script creates two synthetic confirmed Auth accounts, an organization
and workspace, membership, pending invitation and a real private avatar
using the old schema. It fingerprints eight data groups and the sixteen
baseline history rows, verifies a local dry-run contains exactly the four
pending migration filenames, and runs an incremental local migration up
without resetting the fixture database. It checks preservation of all
baseline data and history, downloads and compares the pre-existing avatar,
then runs the existing database lint and pgTAP security tests.

The four pending files are the invitation-conflict fix, the already-merged
provider registry, durable avatar lifecycle and private-schema usage correction. The registry is included
only to reproduce the merged migration set; no inference or provider
activation is part of this rehearsal. The workflow has no hosting
credentials, uses only explicit local CLI flags, and refuses a non-loopback
Storage/Auth destination. A cleanup trap stops only the uniquely named
disposable stack. Source migrations, legacy branches and Python branches
remain unchanged.

## Non-claims and remaining rollout gates

This is a historical version-ID and incremental-upgrade regression
rehearsal, not a production migration bundle. Never copy its temporary
migration files or marker SQL to the hosted project. It cannot establish full parity of the hosted catalog, Vault state,
Auth settings, real data, or actual rollout behavior. The read-only
legacy SQL and function-body comparisons are documented below; the
temporary files must never be deployed as hosted migrations.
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

## Permission correction follow-up

The first exact-head rehearsal at `b9313d62ad43d226a1c599b66020ee70b617392a` passed all eight
workflows. Run 47615684650, job 145975186415, confirmed the three-file
dry-run, all eight synthetic data groups and sixteen baseline history
rows preserved, byte-identical existing avatar, schema lint and 119
pgTAP assertions.

Subsequent read-only catalog inspection found the legacy DeepSeek
migration revoked authenticated USAGE on the private schema, although
the 13 existing authenticated private helpers retained their individual
EXECUTE grants. The credential accessors remain service-only, and no
private tables existed on hosted at inspection time. This conflicts with
the approved foundation's USAGE grant and invoker-wrapper design.
Both legacy migration records match PR #27 source after comment and
whitespace normalization; both current credential function bodies match
the reviewed final definitions. No secret values or decrypted Vault
contents were accessed.

The additive migration `20261206061742_restore_private_schema_usage.sql`, named by Supabase CLI
scaffold run 47617165589, restores only authenticated schema USAGE,
keeps CREATE and anonymous schema access denied, and fails closed if
an existing legacy credential accessor is executable by a client role.
It does not grant any table or function permissions or expose the
private schema through the Data API. Clean installs do not introduce
the legacy credential accessors; the fixture files are isolated from
normal migrations.

The updated rehearsal reproduces the legacy grant loss, checks the actual
authenticated organization RPC returns permission denied for private
schema resolution, verifies the four-file incremental upgrade and
preservation checks, and confirms the same RPC succeeds after correction.
It checks both legacy accessor grants before and after without executing
them, and adds 12 pgTAP privilege assertions to both clean replay and
historical rehearsal. All new exact-head CI must pass. This is not a
hosted permission change or a production rollout authorization.

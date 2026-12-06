# Phase 04–05 completion sprint

Status: Foundation implementation merged and verified in disposable CI; hosted acceptance pending.

## Scope and evidence

Baseline Develop `7f1df3542115651fdc27170b9d5e96b0743b71ca`: Application CI
[47609328332](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47609328332),
Database CI [47609328405](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47609328405)
and Python Core CI
[47609328360](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47609328360) passed.
Account settings PR #51 is merged. Its 194 web tests and 22 browser tests
passed on the exact reviewed head.

## Acceptance criteria

- Team and workspace settings links reflect implemented routes.
- Help is reachable on desktop, mobile and through the palette; no fake
  support submission.
- Sidebar preference survives reload; mobile navigation labels remain visible.
- Workspace settings cannot show previous-workspace mutation feedback or
  accept a mismatched workspace response.
- Two synthetic accounts demonstrate RLS, invitation token rotation,
  cooldown, wrong-account denial, acceptance, conflict, revoke, role change,
  remove, decline and access revocation in the disposable stack.
- Avatar upload/replacement/removal works on disposable Storage.
- All six viewport checks and light/dark axe scans include the new surfaces.
- Full exact-head CI passes with no suppressed assertions.

## Remaining gates and limitations

The invitation fixture intentionally seeds pending invitations with the
authenticated owner token and exercises the existing RPC for rotation.
This does not claim live invitation creation or resend email delivery.
Real SMTP/Resend and controlled hosted account journeys remain blocked
until approved hosting and test inboxes are available. No migration is
applied to hosted Supabase. Read-only hosted drift findings are recorded in
the Phase 04 report; exact SQL reconciliation needs staging. Durable avatar
cleanup across crashes, manual assistive-technology review and optional
email-change/MFA enhancements remain outstanding. Python migration PRs
#49/#52 and the read-only catalog PR #50 remain independent. No deployment,
paid API call, provider inference or merge is authorized.

See [Phase 04](PHASE04_HOSTED_IMPLEMENTATION.md) and
[Phase 05](PHASE05_IMPLEMENTATION.md). Existing issues #3, #4, #17 and #37
retain their scope. Do not mark either phase complete from authored tests.

## Durable avatar recovery follow-up

Application CI on `5a91d64` passed 24 of 25 browser scenarios, including
the two-account invitation journey and actual avatar lifecycle. Both X64
runs stopped at the exact Appearance theme label lookup in the expanded
axe test. The account form now uses a separate associated label and the
account browser test requires its exact accessible name.

The additive avatar lifecycle migration was named by the Supabase CLI on
disposable runner run 47611025073. It reserves immutable user-owned object
paths before upload; publication and retirement of the previous path occur
atomically with the profile update. Storage insert/delete policies deny
unreserved uploads and active-object deletion. Expired reservations and
retired objects remain in a private durable ledger. The service-only
bounded claim advances retry deadlines, and acknowledgement requires
confirmed Storage metadata absence; tombstones prohibit reuse.
Deletion always uses the Storage API, never SQL.

The dedicated server-only AVATAR_CLEANUP_SECRET enables
POST /api/internal/avatar-cleanup. An approved scheduler must invoke
this endpoint with the dedicated bearer secret after coordinated migration
and application rollout. No scheduler, secret or hosted migration is
configured here. Keep the endpoint disabled until that rollout. The
worker accepts no caller-provided paths, scopes or bucket. The existing
immediate cleanup attempts remain bounded, and the job can recover
abandoned staged or retired objects after restart. Untracked historical
orphan objects are not swept automatically. Tombstones remain for the
account lifetime; account deletion/storage retention is separately scoped.

New pgTAP and unit tests cover reservation, denied cross-user access,
missing-upload rejection, immutable retirement, expiry recovery, bounded
retry and service-only cleanup. Full disposable Database CI, generated
types, Application CI and real Storage browser regression are required.
No production action is authorized by this code.

## Exact-head verification and worker integration

PR #53 at `c8156cd32d597b5e100faea803a2a2e79408591b` passed all seven push and pull-request workflows.
Application CI [47611352867](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47611352867)
verified 206 web unit tests, 25 production-mode browser tests, and ARM64
compatibility. Database CI [47611352808](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47611352808)
verified 119 pgTAP assertions, generated types, schema lint and disposable
two-user Python API integration. Python Core CI 47611352823 passed 59 tests.

The follow-up extends the existing avatar browser journey to reserve and
upload a separate real object using the synthetic user's authenticated
Storage API, retire it without immediate deletion, deny an unauthenticated
worker call, execute the protected production-runtime cleanup endpoint,
verify the retired object is absent while the active object remains, and
repeat the worker call to verify idempotency. The service-role credential
and a random worker secret exist only in the disposable CI browser step;
both are masked, never committed, and unavailable during the build. The
worker request runs in Node against the fixed loopback origin, not in the
browser or its trace. Local execution of this suite now requires an
explicitly configured disposable stack, local app origin and dedicated
cleanup secret.

Fresh CI must validate this follow-up. Expired reservations remain covered
by pgTAP; the new integration exercises a retired object, not elapsed
real-time expiry or hosted scheduling. Hosted migration reconciliation,
scheduler configuration, live email delivery and manual accessibility
acceptance remain open. No hosted mutation, deployment or merge.

## Merged verification and hosted rehearsal

PR #53 exact head `de19587b6931ffda459478397f4ac1b577304b03`
passed all seven workflows, including the real cleanup endpoint
integration (206 web unit tests, 25 production-mode browser tests,
119 pgTAP assertions and 59 Python tests). It was merged as
`e6ee5b00f978eda1bfe4f2651cdb51d82e7048cd`, with the identical tested tree.
Post-merge Application CI 47615040024, Database CI 47615039966 and
Python Core CI 47615039963 all passed.

Stage 5 is complete. See the [hosted upgrade rehearsal](PHASE04_HOSTED_UPGRADE_REHEARSAL.md)
for the isolated Stage 6 regression and explicit remaining hosted
reconciliation/rollout gates. Do not mark either phase fully complete.

The first historical rehearsal passed all eight workflows on
`b9313d62ad43d226a1c599b66020ee70b617392a` (119 pgTAP assertions and synthetic-data
preservation). The follow-up restores the original authenticated private
schema USAGE in a new additive migration, with both actual legacy SQL
fixtures and before/after authenticated RPC regression coverage. Review
`PHASE04_HOSTED_UPGRADE_REHEARSAL.md`; new exact-head CI is pending.
Hosted rollout remains unapproved.

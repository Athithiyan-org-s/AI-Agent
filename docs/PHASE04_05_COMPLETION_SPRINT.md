# Phase 04–05 completion sprint

Status: Implemented candidate — testing pending.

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

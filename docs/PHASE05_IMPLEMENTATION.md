# Phase 05 — Application Shell & Design System

**Status: PARTIALLY COMPLETE — final acceptance is not yet met.** The owner approved the sequencing exception to develop Phase 05 while Phase 04 external acceptance remains open. Phase 04 remains **Partially complete**.

## Objective and scope

A responsive authenticated workspace shell was implemented without starting later AI execution phases. The existing server-side /app authentication and verified-email guard remains the boundary; public and authentication routes are not wrapped by the shell.

Excluded: AI provider integrations, chat execution, agent/workflow runtime, knowledge ingestion, billing, production hosting, and Vercel.

## Public landing page refinement

The public homepage no longer renders the internal platform-foundation card or
Phase 04 milestone badge. The existing hero, feature summaries and sign-in and
signup links remain, in a centered single-column layout. Authentication,
workspace provisioning, permissions and phase acceptance gates are unchanged.
Regression coverage checks the removed content and preserved account links.
The homepage uses dynamic viewport height and height-aware spacing to fit
standard desktop, tablet, mobile and landscape viewports without scrolling.
Browser tests assert that the header, hero actions, feature summaries and footer
remain in view and that the document does not overflow. Extremely short or
zoomed viewports retain natural scrolling rather than clipping content. These
layout rules are scoped to the public homepage; other routes remain unchanged.

## Architecture and implementation

- app/app/layout.tsx: server-side session and email-confirmation checks before shell rendering.
- components/app-shell/app-shell.tsx: sidebar, mobile drawer, top bar, workspace selector, breadcrumbs, account menu, theme control, command palette, notifications.
- components/app-shell/routes.ts: centralized navigation groups, route labels, active-route and breadcrumb helpers.
- components/app-shell/icons.tsx: in-project SVG icon set.
- components/app-shell/workspace-selector.tsx: uses authenticated workspace listing and active-workspace endpoints; switching uses existing authorized API and refreshes route context.
- app/app/[module]/page.tsx: future module placeholders; static routes take precedence.
- app/app/team/page.tsx and app/app/settings/page.tsx: resolve active authorized workspace and redirect to existing team/settings screens.
- packages/ui: reusable button, inputs, card, badge, skeleton, spinner, toast, tooltip, tabs, dropdown, dialog, icon button, divider, empty state, page header, avatar.

## Navigation

| Group                    | Routes                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------- |
| Main                     | /app                                                                                |
| AI workspace             | /app/chat, /app/models, /app/compare, /app/agents, /app/agent-teams, /app/workflows |
| Knowledge & productivity | /app/knowledge, /app/documents, /app/research, /app/coding                          |
| Operations               | /app/approvals, /app/integrations, /app/activity                                    |
| Workspace                | /app/workspaces, /app/team, /app/settings                                           |
| Account                  | /app/profile, /app/account-settings                                                 |

Dashboard, profile, workspace list, team, and workspace settings remain implemented. Future modules and Help are clearly labelled placeholders without fake records or inert operational controls. The account settings route is addressed in the Phase 04 follow-up below.

## Shell interactions

- Sidebar: active route, desktop collapse/expand, mobile drawer, backdrop close, Escape close, focus restoration and Tab boundary handling.
- Workspace selector: authorized list and active workspace; loading/error handling; POST switch and router refresh.
- Account menu: profile, workspace management, account settings, POST sign-out through existing server route.
- Theme: Light/Dark/System, local preference, system media query changes while System selected, early document bootstrap to reduce flash.
- Command palette: Ctrl+K/Cmd+K and visible trigger, search filtering, arrow navigation, Enter activation, Escape, focus restoration, route commands and implemented theme commands. Slash shortcut is enabled outside editable controls.
- Notifications: panel and accurate disconnected empty state; no fake unread counts or records.
- Breadcrumbs: centralized route metadata, current-page semantics, readable labels and redacted dynamic workspace IDs.

## Design tokens and responsive styling

CSS variables define semantic backgrounds, foreground, surfaces, primary/secondary, muted, accent, borders, focus, sidebar, status colors and radius. The shared UI package uses the same semantic variables. Reduced-motion preferences are respected.

Breakpoints in CSS: compact sidebar at 1100px; mobile drawer at 767px; narrower breadcrumb/workspace and single-column cards at 430px. Main content is width-constrained and responsive.

## Verification evidence (remediation commit: 5cdbe8410364faf69f69b5ba8448c5e29a8786e7)

The duplicate Playwright test title found on the previous commit was removed. CI on this remediation commit verified the correction. Application CI and Database CI each have one successful run on this SHA; an additional duplicate database run failed because its Supabase DB container could not bind port 55432 (address already in use), while the parallel database run succeeded.

- Application run [46145021305](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46145021305): **passed** format, lint, TypeScript, 61 unit tests, production build, Chromium setup, and all 6 Playwright smoke tests.
- Database run [46145016160](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46145016160): **passed** Supabase startup, migration replay/seed, DB lint, pgTAP, type generation, and generated-type/app typecheck.
- Duplicate Application run [46145016158] is still running at the time of this report check.
- Duplicate Database run [46145021314](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46145021314) failed before migration tests due to CI container port 55432 already in use; this is an environment collision, not a migration/test assertion failure. A parallel run on the same commit passed.

### Automated checks on failing CI snapshot

| Check                          | Result                                   |
| ------------------------------ | ---------------------------------------- |
| Format/whitespace              | Passed                                   |
| ESLint                         | Passed                                   |
| TypeScript                     | Passed                                   |
| Unit tests                     | Passed (61 tests)                        |
| Production build               | Passed                                   |
| Playwright browser smoke suite | **Passed: 6 tests** (remediation commit) |
| Database CI                    | Passed                                   |

## Responsive and accessibility verification

The six requested viewport sizes (375, 430, 768, 1024, 1440, 1920px) have **not been browser-verified against the authenticated shell**. No controlled authenticated Playwright session/test account fixture exists in this repository's CI. CSS breakpoints and responsive behavior were reviewed; component tests cover shell interaction, but this is not equivalent to screenshot/browser verification.

Accessibility review of source and component behavior:

- Landmarks/headings, labelled icon controls, aria-current, labelled theme/workspace controls, command dialog/listbox semantics and visible focus styles are present.
- Keyboard command navigation, Escape dismissal, mobile drawer focus return and focus boundaries are implemented.
- Reduced-motion CSS exists.
- Notifications panel is a non-modal dialog; automated accessibility scan and rendered contrast checks have not been performed.
- Color contrast has not been measured with rendered UI; no formal WCAG certification is claimed.
- Authenticated shell and sign-out end-to-end behavior remain unverified in browser CI.

## Acceptance checklist

| Criterion                                          | Status                                | Evidence / gap                                                                |
| -------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| Authenticated shell/server guard                   | Implemented; partially verified       | Server layout inspected; unauthenticated redirect smoke test pending rerun    |
| Desktop/tablet/mobile navigation                   | Implemented; not fully verified       | CSS/component coverage; authenticated viewport browser checks missing         |
| Active sidebar route                               | Implemented and unit-tested           | Route metadata tests                                                          |
| Authorized workspace switching                     | Implemented and unit-tested           | Existing APIs and membership checks; browser session test unavailable         |
| Account menu/server sign-out                       | Implemented; not fully verified       | Component coverage; authenticated browser test unavailable                    |
| Light/dark/system persistence                      | Implemented and unit-tested           | Browser-local preference; shell browser test unavailable                      |
| Command palette keyboard behavior                  | Implemented and unit-tested           | CI browser suite not yet passed                                               |
| Notification empty state                           | Implemented and unit-tested           | No backend by design                                                          |
| Breadcrumb mapping                                 | Implemented and unit-tested           | Dynamic ID redaction                                                          |
| Shared UI/tokens                                   | Implemented                           | Source review and CI build                                                    |
| Existing dashboard/profile/workspace/team/settings | Preserved; not fully browser-verified | Existing tests and source; authenticated journey unavailable                  |
| Responsive browser tests at six widths             | **Not verified**                      | Requires controlled auth fixture or session                                   |
| Accessibility review                               | Partially reviewed                    | Source review only; automated scan and contrast testing outstanding           |
| Unit tests                                         | Passed: 61                            | Remediation CI                                                                |
| Playwright                                         | **Passed: 6 tests**                   | Application CI run 46145021305                                                |
| Format/lint/type/build                             | **Passed**                            | Application CI run 46145021305                                                |
| Database CI                                        | Passed                                | Run 46145016160 on remediation SHA; duplicate infra-collision run noted above |
| Docs and tracking                                  | Updated                               | Current remediation commit                                                    |
| Commit/push and PR                                 | In progress for remediation           | Verify new SHA and workflow                                                   |

## Known limitations

- No authenticated Playwright fixture, so full shell journeys and screenshots at all six widths cannot be verified without controlled test credentials/configuration.
- Notification backend is intentionally absent.
- Future module routes are placeholders.
- Theme preference is local to the browser, not synced to the account.
- Sidebar collapse is not persisted.
- Help remains a placeholder. Account settings previously remained a placeholder; see the follow-up below.
- Responsive and accessibility reviews are not formal audits.
- Vercel and production runtime configuration are deferred.

## Phase status

**Phase 05 remains PARTIALLY COMPLETE** until the remediation CI succeeds and outstanding authenticated responsive/accessibility verification is addressed or explicitly accepted. Phase 04 remains **Partially complete**; hosted Auth URL/redirect/email-confirmation/SMTP, Resend delivery, and controlled live invitation acceptance remain external. No Vercel deployment was performed.

## Acceptance remediation update

The first Application CI attempt on documentation commit `d39ea15` successfully started disposable Supabase, applied migrations, and provisioned the synthetic confirmed user. It then failed during Prettier parsing of the new accessibility test (TypeScript type syntax). This was corrected in code commit `f1f4b0a80bcd405d18732371861d6005e6eb3f91`. No browser tests had executed on the failed attempt. Application CI and Database CI are rerunning; evidence on the final documentation SHA is still pending.

CI security refinement: local Supabase startup output is suppressed to avoid printing generated service keys, and the ephemeral anon/service keys and generated E2E password are masked in GitHub Actions logs. No secrets are committed.

## Authenticated E2E remediation update

The first full CI browser execution exposed a real public-environment bundling defect: the client helper passed the complete `process.env` object to validation, preventing Next.js from statically replacing `NEXT_PUBLIC_*` variables in the client bundle. The authenticated browser therefore displayed a missing Supabase configuration alert and all login-dependent scenarios failed before authentication. Fixed in `env.ts` by referencing each public variable directly, with a regression unit test. Re-run CI on the fix commit is required before acceptance. Responsive and axe tests did not reach their intended authenticated states in the failed run; no responsive/accessibility pass is claimed.

The next Application CI attempt on `713c634c` failed before tests because `supabase/setup-cli@v1` queried GitHub for the `latest` CLI release and hit an API rate limit. To remove this external GitHub-release lookup from CI, both workflows now use `supabase/setup-cli@v3` with the `v2.stable` CLI maintenance channel. The CLI major is deliberately pinned to v2 to avoid breaking CLI v3 behavior changes; rerun evidence on the workflow-fix SHA is pending.

## December 5 CI acceptance update

On integration commit `bbe289e4d3048de4033850fd7bd17d12ceae2c02`, Application
CI ([47539649915](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47539649915))
passed formatting, lint, typecheck, unit tests, build and 20 Playwright tests.
Database CI ([47539649908](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47539649908))
and hosted runner verification passed. This is draft PR #41 evidence, not a
merged release or proof of live email delivery. The browser suite includes six
responsive viewports, authenticated journeys and automated axe checks.

Issue #37 now proposes running CI browsers against the production build, with
axe-core bundled from the pinned lockfile instead of an external CDN. Preserve
all existing assertions. Re-run the complete suite on the new commit; manual
keyboard, focus, screen-reader and rendered contrast review still require
recorded evidence. The runner/fork policy settings gate remains separate.

## Consolidation acceptance remediation

PR #45 Application CI run 47543691017 passed 19 of 21 browser tests.
Workspace creation/switching passed. The two failures were the command
palette trigger assertion after the background became inert and the
axe label-content-name-mismatch rule on adjacent navigation label/badge
and account initials/email text. The candidate adds explicit text
separators, unit regressions and a DOM-based trigger state assertion
while preserving the modal's inert background and focus restoration.
The existing axe scan and all responsive checks remain enabled.

Exact-head CI and live acceptance remain required. No production
acceptance, merge or deployment is claimed.

The subsequent run 47593159976 stopped on formatting in the shell. The
space separators are now part of the corresponding text nodes, rather
than standalone JSX whitespace. The visible words, ARIA names, inert
behavior and regression assertions are unchanged; CI must verify them.

## Downstream accessibility scan readiness

PR #45 passed its synchronized push and pull-request Application and Database
CI. In subsequent runs 47593853936 (PR #46) and 47593877062 (PR #47), 20 of 21
browser tests passed; both failed the axe page-has-heading-one rule on
profile-dark. The shell supplies an unconditional route-level h1, and the
same source trees previously passed all 21 browser tests. This is consistent
with an audit starting before the streamed layout and profile have loaded,
not yet proof of a deterministic accessibility defect. The candidate waits
for the profile URL, hydrated shell, visible page heading, loaded form,
correct theme and visible dialogs before auditing each intended state. No
axe rules, tags, assertions or test cases are disabled; no arbitrary sleeps
or retries are added. Fresh full CI must confirm the remediation.

PR #45 remains unchanged with its passing checks. Hosted Phase 04/05
acceptance and approval requirements remain outstanding. No merge or
deployment is authorized.

## Account settings follow-up — 2026-12-06

Owner browser verification exposed the Phase 04 account-settings placeholder.
The candidate adds a real account settings route under the verified-email
layout. It uses the shell's existing authenticated email and appearance
state, synchronizes theme changes in both controls and retains local browser
persistence. It links to the existing profile, password-recovery and
workspace pages and submits sign-out to the existing POST route. Navigation
now labels the implemented settings page available, not planned. Unit and
authenticated browser coverage must pass on the exact candidate. No new
authentication mutation or backend dependency is introduced. Email changes,
MFA, hosted recovery delivery, manual accessibility and other release gates
remain open. This is a source implementation follow-up, not a hosted
acceptance claim.

## Phase 04–05 completion sprint — 2026-12-06

PR #51 merged the Account Settings implementation after 194 web unit tests
and 22 browser tests passed on its exact candidate. Develop baseline
`7f1df3542115651fdc27170b9d5e96b0743b71ca` passed Application, Database and Python Core CI.

The next candidate labels the existing Team and Workspace Settings routes
available, supplies a real Help & Support page with working internal links,
safe problem-reporting guidance and honest capability limitations, and
provides Help access through the desktop sidebar, mobile drawer and command
palette. The desktop collapsed preference is stored locally and restored
after reload without hiding the mobile drawer labels. No support-ticket
backend or AI execution is simulated. Workspace settings discard pending
save feedback on route change; unit regression coverage is included.

New tests extend all six viewport overflow checks and light/dark axe
scans to account settings, team, workspace settings and help. A separate
browser journey checks sidebar persistence, help navigation and mobile
drawer usability. Phase 04 adds two-account and avatar browser tests
against the existing disposable Supabase stack. Exact-head formatting,
lint, type-check, unit, production-build and browser CI must pass before
acceptance. Manual keyboard/focus, screen-reader, rendered contrast and
touch-target review remain human/assistive-technology verification gates.
No deployment or Python migration branch change is included.

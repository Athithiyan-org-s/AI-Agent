# Phase 05 — Application Shell & Design System

**Status: PARTIALLY COMPLETE — final acceptance is not yet met.** The owner approved the sequencing exception to develop Phase 05 while Phase 04 external acceptance remains open. Phase 04 remains **Partially complete**.

## Objective and scope

A responsive authenticated workspace shell was implemented without starting later AI execution phases. The existing server-side /app authentication and verified-email guard remains the boundary; public and authentication routes are not wrapped by the shell.

Excluded: AI provider integrations, chat execution, agent/workflow runtime, knowledge ingestion, billing, production hosting, and Vercel.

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

Dashboard, profile, workspace list, team, and workspace settings remain implemented. Future modules and Account Settings/Help are clearly labelled placeholders without fake records or inert operational controls.

## Shell interactions

- Sidebar: active route, desktop collapse/expand, mobile drawer, backdrop close, Escape close, focus restoration and Tab boundary handling.
- Workspace selector: authorized list and active workspace; loading/error handling; POST switch and router refresh.
- Account menu: profile, workspace management, account-settings placeholder, POST sign-out through existing server route.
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
- Account Settings and Help remain placeholders.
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

## Prerequisite completion sprint update — 2026-12-05

- Requested audit baseline: `991f7a50b876278ded3e163ab87b11607379a9b5`; exact latest Develop head: `073c2dbc3fa0e3becb1774a9ef814e90cbbefd5d`.
- PR #25 remains open and unmerged. Its trigger correction targets Develop and the existing feature branch; it has not been integrated into Develop.
- Latest observed Application CI run `47382959626` failed at formatting/whitespace before lint, type-check, unit, build, or Playwright. Latest observed Database CI run `47382959650` passed on the earlier PR commit `192f170514d0be67091c4052c661c34953532b9`.
- The six authenticated viewport sizes (375, 430, 768, 1024, 1440, 1920) still have no executed screenshot evidence. Authenticated axe and rendered contrast checks were not executed. No violations were suppressed and no assertions were removed.
- GitHub Actions browser access was unauthenticated, so no current-Develop manual dispatch was possible.

**Updated classification: PARTIALLY COMPLETE.** Green current CI and authenticated responsive/accessibility evidence remain outstanding.

## Prerequisite sprint checkpoint — 2026-12-05

PR #25 is open and draft at head 7a58985f34124602b1358fd4c555525431754445. Its trigger correction is not integrated into Develop. The latest completed PR #25 merge-head checks were Application CI run 47382959626, which failed at formatting before lint, typecheck, tests, build, or browser tests, and Database CI run 47382959650, which passed database validation and generated-type/application typecheck.

The current head has not produced a completed Application CI or Database CI result. Authenticated six-viewport screenshots, axe results, rendered contrast measurements, and manual interaction evidence therefore remain unverified. Phase 05 remains PARTIALLY COMPLETE.

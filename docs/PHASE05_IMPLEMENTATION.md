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

| Group | Routes |
|---|---|
| Main | /app |
| AI workspace | /app/chat, /app/models, /app/compare, /app/agents, /app/agent-teams, /app/workflows |
| Knowledge & productivity | /app/knowledge, /app/documents, /app/research, /app/coding |
| Operations | /app/approvals, /app/integrations, /app/activity |
| Workspace | /app/workspaces, /app/team, /app/settings |
| Account | /app/profile, /app/account-settings |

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

## Verification evidence (latest checked head: 90dd6bf23b90a836bd909a548c5c1fbc5414616d)

**Application CI failed** on this commit in the Playwright test-discovery stage, before any browser tests ran. Root cause: the same test title, “protected application routes redirect unauthenticated visitors to sign in”, was declared twice in tests/e2e/auth-workspace.spec.ts. The duplicate has been removed in this continuation; the fix must be verified by CI on the new commit.

- Application run [46143736282](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46143736282): formatting, lint, type-check, unit tests and production build passed; Browser smoke tests failed on duplicate test title, so **Playwright test cases did not execute**.
- Earlier duplicate Application run [46143732571](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46143732571) failed for the same reason.
- Database run [46143736268](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46143736268): passed migration replay/seed, DB lint, pgTAP, generated database types, and type-check.
- Latest commit after remediation and its CI results are recorded in the PR/Progress docs after the workflow finishes.

### Automated checks on failing CI snapshot

| Check | Result |
|---|---|
| Format/whitespace | Passed |
| ESLint | Passed |
| TypeScript | Passed |
| Unit tests | Passed (61 tests) |
| Production build | Passed |
| Playwright browser smoke suite | **Failed before test execution** (duplicate test title) |
| Database CI | Passed |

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

| Criterion | Status | Evidence / gap |
|---|---|---|
| Authenticated shell/server guard | Implemented; partially verified | Server layout inspected; unauthenticated redirect smoke test pending rerun |
| Desktop/tablet/mobile navigation | Implemented; not fully verified | CSS/component coverage; authenticated viewport browser checks missing |
| Active sidebar route | Implemented and unit-tested | Route metadata tests |
| Authorized workspace switching | Implemented and unit-tested | Existing APIs and membership checks; browser session test unavailable |
| Account menu/server sign-out | Implemented; not fully verified | Component coverage; authenticated browser test unavailable |
| Light/dark/system persistence | Implemented and unit-tested | Browser-local preference; shell browser test unavailable |
| Command palette keyboard behavior | Implemented and unit-tested | CI browser suite not yet passed |
| Notification empty state | Implemented and unit-tested | No backend by design |
| Breadcrumb mapping | Implemented and unit-tested | Dynamic ID redaction |
| Shared UI/tokens | Implemented | Source review and CI build |
| Existing dashboard/profile/workspace/team/settings | Preserved; not fully browser-verified | Existing tests and source; authenticated journey unavailable |
| Responsive browser tests at six widths | **Not verified** | Requires controlled auth fixture or session |
| Accessibility review | Partially reviewed | Source review only; automated scan and contrast testing outstanding |
| Unit tests | Passed on prior snapshot | 61 total |
| Playwright | **Not passed** | Duplicate title fixed; new run needed |
| Format/lint/type/build | Passed on prior snapshot | New commit CI required |
| Database CI | Passed | Latest checked run on snapshot |
| Docs and tracking | Updated | Current remediation commit |
| Commit/push and PR | In progress for remediation | Verify new SHA and workflow |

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

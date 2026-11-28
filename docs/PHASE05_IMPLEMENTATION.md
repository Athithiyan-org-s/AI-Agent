# Phase 05 — Application Shell & Design System

**Status: In progress — acceptance verification pending.** The owner explicitly approved Phase 05 development while Phase 04 external acceptance remains open. This sequencing exception does not change Phase 04's **Partially complete** status.

## Objective and boundaries

Build a coherent, responsive, accessible authenticated workspace shell without implementing later AI execution features. Public/authentication routes remain outside the shell. The protected `/app` layout still performs server-side Supabase session and verified-email checks before rendering the shell.

Excluded: provider connections, model execution, chat, agents, workflows, tool execution, knowledge ingestion, billing, production deployment, and Vercel setup.

## Implemented architecture

- `app/app/layout.tsx`: existing server-side authentication/verified-email boundary, now renders the client shell only after checks pass.
- `components/app-shell/app-shell.tsx`: responsive navigation, top bar, breadcrumbs, workspace selector, account menu, theme selection, command palette, notifications foundation.
- `components/app-shell/routes.ts`: centralized navigation groups, route labels, active-route matching, and breadcrumb mapping.
- `components/app-shell/icons.tsx`: lightweight SVG icon component, avoiding a new icon dependency.
- `components/app-shell/workspace-selector.tsx`: uses existing authenticated `/api/workspaces` and `/api/workspaces/active` endpoints; switch requests are server-authorized and refresh the server context.
- `app/app/[module]/page.tsx`: clearly marked placeholders for future single-segment modules. Existing static pages continue to take precedence.\n- `app/app/team/page.tsx` and `app/app/settings/page.tsx`: server-side redirects resolve the active workspace through an authorized membership query, then route to the existing workspace team/settings pages; if no active membership exists, redirect to workspace management.

## Navigation map

| Group | Routes |
|---|---|
| Main | `/app` |
| AI workspace | `/app/chat`, `/app/models`, `/app/compare`, `/app/agents`, `/app/agent-teams`, `/app/workflows` |
| Knowledge & productivity | `/app/knowledge`, `/app/documents`, `/app/research`, `/app/coding` |
| Operations | `/app/approvals`, `/app/integrations`, `/app/activity` |
| Workspace | `/app/workspaces`, `/app/team`, `/app/settings` |
| Account | `/app/profile`, `/app/account-settings` |

The profile, workspace listing, workspace team, and workspace settings pages remain implemented. The top-level Team and Workspace settings links redirect to the selected authorized workspace's existing pages. Workspace-specific team and settings pages link to one another. Future module routes state that they are not implemented and contain no simulated records or inert action buttons.

## Shell interactions

- Sidebar: active route indicator; desktop collapse/expand; mobile drawer with close button, backdrop dismissal, Escape, and focus restoration/trapping.
- Top bar: mobile navigation toggle, breadcrumbs, workspace selector, command palette, notifications, theme selector, and account menu.
- Workspace selector: loads authorized memberships and active workspace, displays loading/error states, POSTs the selected workspace ID to the existing authorized endpoint, then calls router refresh.
- Account menu: profile, workspace management, account-settings placeholder, and POST sign-out through the existing server route. Menu supports keyboard tab navigation and arrow-key movement.
- Command palette: Ctrl+K / Cmd+K and visible trigger; text filtering; arrow-key selection; Enter activation; Escape; focus management; navigation commands and implemented light/dark/system theme actions. Slash also opens the palette outside editable controls.
- Notifications: panel and close controls with an honest empty state. No fake unread counts, records, or backend.
- Breadcrumbs: centralized route labels, current-page semantics, and dynamic workspace ID redaction.

## Design tokens and shared UI

Global CSS custom properties define background/foreground, surfaces, primary/secondary, muted, accent, border, focus, sidebar, status colors, and radius. Root theme bootstrap applies saved preference before hydration to reduce theme flash. Theme choices are Light, Dark, and System and persist in local storage. System preference changes are observed while System mode is active.

The shared `@ai-platform/ui` package uses semantic CSS-variable-based styling and exports Button, Input, Textarea, Card, Badge, Skeleton, Spinner, Toast, Tooltip, Tabs, Dropdown, Dialog, IconButton, Divider, EmptyState, PageHeader, and Avatar.

## Responsive behavior

- Desktop: persistent sidebar and full top bar.
- Up to 1100px: compact icon sidebar.
- Up to 767px: sidebar replaced by mobile drawer; compact top bar.
- Up to 430px: condensed breadcrumbs/workspace selector and one-column cards.
- Main content uses a centered maximum width; forms/cards wrap; CSS supports reduced-motion preference.

Target viewport validation widths: 375, 430, 768, 1024, 1440, 1920px. Authenticated Playwright browser validation requires a controlled session; this repository currently has no CI test-user session fixture, so responsive shell interaction is covered by component tests and CSS review rather than authenticated browser screenshots at all widths.

## Accessibility

Semantic landmarks and heading hierarchy, visible focus styling, labelled icon controls, active route `aria-current`, labelled workspace/theme controls, dialog/listbox semantics for the palette, keyboard navigation, Escape dismissal, mobile drawer focus trap/restoration, and reduced-motion CSS are included. Status uses text as well as color. Color contrast still requires a final WCAG audit with rendered screenshots.

## Tests added/updated

- App-shell component tests: render/navigation, sidebar collapse/expand, mobile drawer/Escape, command palette shortcut/filter/Enter, notifications empty state, theme persistence, account menu/sign-out route, active dashboard route.
- Route metadata tests: dashboard exact matching, nested workspace route active state, dynamic breadcrumb label.
- Workspace selector tests: authorized option display, switch API request/refresh, error/disabled state.
- Existing protected-layout test updated for shell integration.
- Playwright adds unauthenticated protected-route redirect test.

## Verification

GitHub Actions Application CI and Database CI are triggered on feature-branch pushes. The Phase 05-specific CI results are pending in this report; final results must be recorded from the run associated with the final implementation commit. The owner cannot run a local terminal/Docker workflow; CI is the supported verification route.

Checks intended by CI: Prettier/whitespace, lint, TypeScript, unit tests, production build, Chromium installation, browser smoke tests, and disposable Supabase migration/database tests.

## Known limitations

- No controlled authenticated Playwright session is configured, so authenticated shell E2E coverage and screenshot-based viewport tests are not yet available.
- Notifications have no backend by design.
- Future module placeholders are navigation only.
- Theme preference is browser-local, not synchronized to the profile.
- Sidebar collapse preference is not persisted.
- Account settings and Help/support remain future placeholders. Team and Workspace settings are implemented by resolving the selected authorized workspace and redirecting to its existing page.
- Vercel deployment and all production runtime secrets remain deferred.

## Phase status

Phase 05 remains **In progress** until final CI and acceptance evidence passes. Phase 04 remains **Partially complete** pending hosted Supabase Auth Site URL/redirect allow-list, email confirmation/Auth SMTP, Resend invitation delivery, and controlled live-account acceptance. No deployment was performed.

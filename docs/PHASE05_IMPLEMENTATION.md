# Phase 05 — Application Shell & Design System

**Status: PARTIALLY COMPLETE — acceptance CI and findings review pending.** Phase 04 remains partially complete; Phase 05 sequencing was owner-approved.

## Scope / architecture

Protected authenticated shell: responsive sidebar, mobile drawer, top bar, centralized route metadata, breadcrumbs, authorized workspace selector, account menu/server-side sign-out, Light/Dark/System theme, command palette, truthful notifications empty state, semantic tokens and shared UI. Existing server-side Supabase auth and verified-email guards remain. Public/auth pages are outside the shell.

No AI provider, chat/agent/workflow runtime, billing, hosting, production Auth configuration or Vercel deployment is in scope.

## Disposable authenticated test setup

Application CI starts local Supabase using the repository config, applies actual migrations/seed, and creates a confirmed synthetic user via the local Auth Admin API. The password is generated per CI job and passed via GitHub Actions environment. The local service-role key is used only during fixture creation and is not passed to Playwright or Next.js. Trigger provisioning creates profile/workspace membership. Playwright signs in through the actual UI and accesses the protected layout; no auth bypass or mocked Supabase authentication. CI runner services are disposable.

## New browser coverage (results pending)

- Signed-out protected-route redirect (existing smoke test).
- Confirmed test-user real login; shell/dashboard.
- Profile navigation, breadcrumbs and settings redirect.
- Workspace list, organization workspace creation and authorized switch.
- Command palette shortcut, filtering, Enter navigation and Escape.
- Theme persistence; notification empty state and dismissal.
- Mobile drawer open/close, Escape and focus restoration.
- Server-side sign-out and protected-route denial afterward.
- Responsive authenticated dashboard/profile checks at 375×812, 430×932, 768×1024, 1024×768, 1440×900, 1920×1080.
- Horizontal overflow, top controls, dialog/popover bounds, drawer bounds.
- Screenshots uploaded as 14-day CI artifact.
- axe-core 4.10.3 scans dashboard/profile, light/dark, command palette, notifications and mobile drawer. CDN access is required; failures are not skipped.

## Evidence

Pre-acceptance commit `c56cf5576ffcd1480482e2333a5a55b5d292f64d`: Application CI [46145299171](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46145299171) and Database CI [46145299172](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/46145299172) passed. These are historical baseline only, not evidence for the new suite.

Acceptance implementation commit: `750d705c8336b8cfd8b0a732bc5e87bedd8b94a2`. CI results on the final commit and screenshot artifacts are pending and will be recorded after runs complete.

## Acceptance table

| Criterion | Status |
|---|---|
| Shell and protected route implementation | Implemented |
| Real disposable-user login / authenticated shell | CI pending |
| Workspace list and authorized switching | CI pending |
| Profile/settings route journey | CI pending |
| Command palette/theme/notification | CI pending |
| Sign-out and post-signout denial | CI pending |
| Six authenticated viewport sizes | CI pending |
| Screenshot artifacts | Pending CI |
| Automated axe scans | Pending CI |
| Rendered contrast scan | Pending axe CI |
| Manual screen-reader review | Not performed |
| Formal WCAG certification | Not claimed |
| Application/Database CI on final SHA | Pending |

## Limitations and phase boundaries

- axe is loaded from a pinned CDN in the browser-test job; network failure fails the test.
- CI screenshots use only synthetic data and are retained 14 days.
- Theme preference is local storage, not profile sync; sidebar collapse is not persisted.
- Hosted Auth URL/redirect allow-list, confirmation SMTP, real Resend invitation delivery and controlled account-to-account invitation acceptance remain Phase 04 tasks.
- Vercel remains deferred. No production secrets or hosted configuration are changed.
- Phase 06 remains unstarted.

**Phase 05 remains PARTIALLY COMPLETE pending CI evidence and remediation.**

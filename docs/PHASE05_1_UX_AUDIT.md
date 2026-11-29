# Phase 05.1 — UX Audit & Enhancement Plan

**Audit date:** 2026-11-29  
**Branch:** `feat/ai-platform-foundation`  
**Audit type:** Repository-source review of the current UI (not a live browser/screenshot audit).  
**Status:** Source audit documented; UX-01–UX-18 implementation checkpoints committed, UX-19–UX-21 verification remains open. Automated test execution, CI, browser, responsive and accessibility evidence are pending.

## Evidence inspected

- `apps/web/src/app/app/page.tsx` — dashboard
- `apps/web/src/app/app/layout.tsx` — authenticated shell guard
- `apps/web/src/components/app-shell/app-shell.tsx` — application shell, navigation, command palette, theme, account and notification surfaces
- `apps/web/src/components/app-shell/routes.ts` — route/navigation metadata
- `apps/web/src/app/app/[module]/page.tsx` — module placeholders
- `apps/web/src/app/app/profile/page.tsx` — profile form/avatar
- `apps/web/src/app/app/workspaces/page.tsx` — workspace list/create/switch
- `apps/web/src/app/app/workspaces/[workspaceId]/team/page.tsx` — membership and invitations
- `apps/web/src/app/app/workspaces/[workspaceId]/settings/page.tsx` — workspace settings
- `apps/web/src/app/globals.css` — tokens, shell, page styling and breakpoints
- `apps/web/src/components/app-shell/app-shell.test.tsx` — shell interaction tests

This audit is intentionally limited to source inspection. Responsive browser verification, visual screenshots, real authenticated journeys, and rendered contrast measurements are still pending and remain Phase 05 acceptance work.

## Implementation checkpoint\n\n- [Route and state inventory](./PHASE05_1_ROUTE_STATE_INVENTORY.md) added with existing routes, source-verified behavior, UX state requirements, phase ownership, and verification caveats.\n- Shared feedback CSS contract added in `globals.css` (`.feedback`, `.feedback-error`, `.feedback-success`, `.feedback-info`, `.feedback-warning`) while retaining legacy `.notice`, `.error`, and `.success` classes. This is additive and avoids breaking existing pages.\n- Workspace management, profile, team, and workspace settings pages now have loading/empty/error/retry feedback, mutation success/error messaging, and busy-state guards for duplicate actions.\n- Added focused Vitest coverage for profile, workspace, team, and workspace settings loading/retry/validation/busy/success states. These tests are committed but have not yet been executed in this environment.\n- Dashboard UX-03 refresh committed: available account/workspace/team actions are grouped separately from roadmap capabilities; team CTA routes to the selected workspace's team page when a workspace is known; copy explicitly states planned AI links are informational placeholders. Responsive styling added for section hierarchy and full-width mobile CTA.
- Remaining UX-02 work: complete settings/team mutation tests, improve per-action confirmations and stale-feedback handling, and run the full app test/typecheck/lint/build CI suite.
- UX-03 implementation is source-only and not yet browser-verified or covered by executed tests.
- UX-06 navigation clarity increment: navigation metadata distinguishes available foundation routes from planned modules; sidebar badges and command-palette descriptions identify planned destinations; collapsed navigation provides accessible labels that include planned status. Focused metadata/shell tests were added but not executed.
- UX-04 team increment: member identifiers are explicitly labelled (no invented identity data); joined date shown when API supplies it; member and invitation requests fail independently; invitation retry reloads only invitations; invite/resend feedback distinguishes delivery success, missing configuration and delivery failure. Focused tests added for independent invitation retry, role update feedback and removal confirmation. Tests remain unexecuted. Responsive row styling was added for narrow screens.\n\n## Current product snapshot

The application currently provides an authenticated workspace shell, a foundation dashboard, workspace switching and organization creation, profile editing/avatar upload, workspace team membership and invitation management, workspace settings, route placeholders, command palette, theme selector, account menu, and an honest disconnected-notifications state.

Most AI navigation destinations are placeholders. No real AI runtime, agent execution, workflow engine, knowledge ingestion, integration connections, approvals, or analytics should be implied by the UI yet.

## Findings and priorities

### P0 — Trust, usability and verification

1. **The dashboard communicates foundation status but is not yet an operational command center.** It displays workspace/profile/team summary cards and a roadmap message; it does not expose task/agent/activity metrics. Keep it honest, but improve information hierarchy and make next steps actionable using implemented features only.
2. **Authenticated visual acceptance is missing.** Source CSS contains responsive breakpoints, but the report confirms browser validation at six widths, accessibility scanning, and rendered contrast checks have not been performed. This is a Phase 05 blocker, not a Phase 05.1 redesign assumption.
3. **Navigation is broad relative to implemented functionality.** The shell exposes many AI/operations destinations that lead to clear future-phase placeholders. Consider grouping or visually separating “Available” from “Planned” without hiding roadmap intent or pretending functionality exists.
4. **Workspace/team flows need stronger loading and empty states.** Workspace listing, member list and invitations should explicitly render loading, empty, error and retry states; some pages currently show an empty array as a blank region or generic message.
5. **Error and success feedback is inconsistent.** Profile/workspace/team pages use inline notices, but errors are not always cleared at the start of every action and some update/revoke/remove actions lack busy-state protection. Standardize feedback patterns and prevent duplicate submissions.

### P1 — Core screen polish

6. **Dashboard cards need a clearer action hierarchy.** Make primary actions (workspace management, profile, team) more obvious; improve the content density and responsive card layout while keeping the existing verified-data-only approach.
7. **Profile form is technically functional but developer-oriented.** Exposing raw Preferences JSON is not approachable for typical users. Replace it with structured preference controls only after the supported preference schema is confirmed; retain safe validation and a fallback for advanced editing if needed. Improve avatar upload/remove feedback and busy states.
8. **Workspace management needs lifecycle UX.** Add skeleton/loading, no-workspace state, refresh/retry, disabled state during switch, success/error feedback, and clearer organization creation validation. Preserve authorization behavior.
9. **Team screen exposes truncated user IDs rather than human identity.** Where safe and available, display member names/email with role/status; otherwise make IDs explicitly labelled as identifiers. Add loading/empty/retry states and guard role/remove/revoke/resend operations against duplicate clicks. Confirm destructive actions and explain consequences.
10. **Workspace settings need a stronger form structure.** Separate workspace and organization fields, explain slug constraints, show a save/loading state, and avoid losing edits on errors.
11. **Shell information density and responsive actions.** At mobile widths, the workspace selector, command palette, theme, notifications and account actions compete for space. Browser-check the 375/430px layouts and adjust priorities, accessible labels and hit areas. At tablet widths the compact icon-only sidebar should offer a reliable accessible name/tooltip for each item.
12. **Placeholder presentation needs consistency.** Ensure all future-module pages consistently identify phase/dependency, give a useful path back, and do not use labels like “Explore” if the target is only a placeholder. Consider showing a single short roadmap entry point rather than repeated generic CTA content.

### P2 — Design system and quality

13. **Design primitives are partly duplicated.** Auth/dashboard/app-shell patterns and shared UI package should be reviewed for consistent buttons, cards, field labels, badges, notices, spacing and typography. Avoid introducing a second component system.
14. **Color and theme tokens require rendered audit.** Semantic variables exist for light/dark themes; measure contrast on actual combinations (muted text, sidebar active/hover, status colors, primary controls, focus states) and document failures/fixes.
15. **Motion and state behavior.** Reduced-motion CSS exists. Confirm interactions do not rely on animation, and provide stable loading transitions without layout shifts.
16. **Accessibility review should include keyboard and screen-reader semantics.** Source has labels, focus styles, route-current semantics and keyboard handlers; inspect dialog focus trapping/restoration, menus, listbox/combobox patterns, mobile drawer, notifications dialog, and status announcements with automated plus manual testing.

## Recommended implementation sequence

### UX-01 — Route and state inventory
- Record every real route, placeholder, owner phase and available action.
- For each existing screen, capture loading, empty, error, success and disabled states.
- Confirm the source of every displayed value.

**Acceptance:** inventory is reviewed; no placeholder is mistaken for a functional feature.

### UX-02 — Shared interaction/feedback patterns
- Standardize loading/skeleton, empty state, error/retry, success, disabled/busy, confirmation and field validation.
- Reuse existing `@ai-platform/ui` primitives where possible.
- Avoid introducing duplicate components.

**Acceptance:** existing screens use consistent patterns; duplicate submission is prevented for mutation actions.

### UX-03 — Dashboard refresh
- Improve welcome, workspace context, action cards and roadmap/foundation status.
- Show only data already backed by APIs.
- Make CTA labels accurate to the target state.

**Acceptance:** dashboard is responsive, data-truthful, and provides clear actions without mock metrics.

### UX-04 — Workspace and team experience
- Workspace list/create/switch; team member/invitation operations; workspace settings.
- Add empty/loading/retry states, action busy states, validation, identity labels and destructive confirmations.
- Keep server/database authorization as source of truth.

**Acceptance:** existing workspace journeys are covered by controlled authenticated tests and no permission checks are weakened.

### UX-05 — Profile experience
- Replace raw JSON preference editing with schema-supported controls (schema discovery required first).
- Improve upload/remove/save progress and errors.
- Add accessible avatar and form feedback.

**Acceptance:** valid preferences round-trip; invalid input is rejected safely; avatar actions have clear feedback.

### UX-06 — Navigation and placeholder IA
- Clarify implemented vs planned destinations.
- Tune grouping/collapse behavior, tooltips, mobile drawer and command search.
- Improve placeholder copy and CTA accuracy.

**Acceptance:** every navigation link has a valid destination, status is clear, and keyboard/mobile navigation works.

### UX-07 — Visual/accessibility acceptance
- Browser screenshots at 375, 430, 768, 1024, 1440 and 1920px, authenticated test fixture.
- Automated axe/WCAG scan plus manual keyboard, focus, screen-reader semantic and contrast review.
- Test light/dark/system, reduced motion, overflow, sticky header and drawer.

**Acceptance:** evidence and remediation results are recorded; all required checks pass or remaining issues are explicitly accepted.

## Out of scope for this phase (owned by existing roadmap phases)

- Agent runtime, model execution, streaming, task lifecycle, retry/cancel — **Phase 06**
- Multi-agent delegation and task graph — **Phase 07**
- Memory/knowledge ingestion, retrieval and citations — **Phase 08**
- Tool connections, registry and permissions — **Phase 09**
- Workflow execution/scheduling — **Phase 10**
- Marketplace publishing and sharing — **Phase 11**
- Operational metrics, tracing, scaling, enterprise controls — **Phase 12**

Phase 05.1 may design UI patterns for these later capabilities, but must not implement duplicate backend scope or show fake data.

## Immediate next implementation target

Start with **UX-01 + UX-02**, then proceed to dashboard/workspace improvements in small PR-sized changes. Complete the Phase 05 authenticated responsive/accessibility acceptance before claiming production readiness.


## UX-04 workspace management refinement checkpoint

- Workspace management now fetches active-workspace context alongside the membership list and marks the current workspace explicitly with a dedicated responsive badge (not hidden at mobile breakpoints); the current selection is not offered as a redundant switch action.
- Active-context failure is non-blocking: the membership list remains usable, a warning is shown, and switching is still possible.
- Workspace switching exposes an in-progress status, row-level `aria-busy`, and preserves retryability with inline error feedback when the server rejects the request.
- Organization slug guidance is associated with the field; editing fields clears stale errors.
- Focused tests were added for active workspace state, list retry, switching failure, and duplicate creation prevention. **Not executed**; local dependencies and browser environment are unavailable.


## UX-05 profile refinement checkpoint

- Profile sections now have clearer hierarchy and explanatory copy for display name, preferences, and avatar.
- Preferences JSON includes a format action; object-only validation remains enforced and corrections clear stale errors/success feedback.
- Avatar storage paths are no longer exposed in the page copy. A failed signed-image preview falls back to a neutral placeholder instead of a broken image.
- Avatar removal now requires confirmation. Avatar upload success is distinguished from a preview-refresh failure; upload and removal actions remain busy-guarded.
- Added tests for preference formatting and corrected feedback, declined avatar removal, and broken-preview fallback. **Tests are not executed** in this environment.


## UX-07 cross-page consistency checkpoint

- Workspace settings now use the same busy-state semantics as profile/workspace flows (`aria-busy` on the form and containing section), clear stale success/error feedback as fields are edited, and provide slug format guidance associated with the input.
- Focused tests cover the accessible slug help relationship and recovery after a save error. Tests have been added but remain unexecuted.
- Remaining UX-07 review: inspect team invitation/mutation status consistency and shell/page heading hierarchy, then proceed to responsive browser and accessibility evidence. No browser verification was performed as part of this source-only change.


## UX-07 team interaction consistency

- Team screen now announces busy state for mutations at the page, member, invitation and invite-form levels using `aria-busy`.
- Invitation email and role controls have explicit associated labels; editing them clears stale mutation feedback.
- Member-removal and invitation-revocation confirmations use `window.confirm` explicitly.
- Added regression coverage for invitation failure recovery and control labeling. Test execution and browser validation remain pending.


## UX-07 app-shell accessibility checkpoint

- Navigation links now always have explicit accessible names and matching title text, including at the tablet breakpoint where CSS turns the sidebar into icon-only navigation. Planned destinations retain their planned qualifier in those names.
- Added focused regression coverage for explicit link names and the mobile drawer's initial focus, Escape dismissal, and focus restoration.
- **Verification pending:** tests are committed but not executed; no browser/screen-reader evidence yet.


## UX-07 workspace selector recovery checkpoint

- Workspace membership retrieval and active-workspace context lookup now fail independently. When membership succeeds but active context is unavailable, the selector remains usable with a warning and a safe first-membership fallback.
- A retry action reloads workspace context after a loading failure. Switching is guarded against duplicate submissions and the selector reports loading/switching state via `aria-busy`.
- Regression tests cover degraded active-context lookup and membership-load retry. Tests remain unexecuted; browser verification pending.


## UX-07 application-shell keyboard checkpoint (2026-11-29)

- Added a visible-on-focus **Skip to main content** link.
- Account menu moves focus to its first item when opened and returns focus to its trigger when dismissed with Escape.
- Notifications close action and Escape return focus to the notifications trigger.
- Command palette regression test verifies search focus on open and focus restoration to its trigger after Escape.
- Removed duplicate navigation title attribute while retaining explicit accessible names and planned-state titles.
- Added focused regression tests for skip link, account menu, notification close and command palette focus lifecycle.
- **Verification remains pending:** tests have been committed but not run; no authenticated browser, screen-reader, responsive, or CI evidence is available yet.


## UX-07 narrow mobile topbar checkpoint (2026-11-29)

- At widths up to 430px, the topbar now wraps into a breadcrumb/navigation row and a dedicated actions row instead of forcing workspace, command, notification, theme and account controls to compete horizontally.
- Workspace selector can shrink within the actions row; action buttons retain their touch-sized hit area and do not flex-collapse.
- A source-level regression test asserts the mobile navigation and all topbar controls remain present and accessible. **Not executed**; this is not a substitute for viewport browser evidence at 320/375/430px.


## UX-07 popover and command-palette behavior checkpoint (2026-11-29)

- Account and notification popovers dismiss on outside pointer interaction without moving focus away from the user's clicked target.
- Account and notification popovers remain mutually exclusive.
- Command-palette Arrow Up/Down selection wraps around the filtered result list and safely remains at index zero when there are no results.
- Regression tests added for outside dismissal, mutual exclusion, and command selection wrapping. **Not executed**; keyboard and pointer behavior still require browser verification.


## UX-07 mobile drawer checkpoint (2026-11-29)

- Opening the mobile navigation drawer locks background body scrolling and restores the prior overflow style on dismissal/unmount.
- Keyboard Tab/Shift+Tab wraps at both focus boundaries; if focus escapes the drawer, the next Tab cycle redirects back to its first/last control.
- Regression tests added for body scroll restoration and focus trapping. **Not executed**; browser validation remains pending.


## UX-07 command palette accessibility checkpoint (2026-11-29)

- Search results are announced through a polite live status region; the combobox describes that region.
- Active-descendant IDs are now stable, valid result IDs rather than route-derived IDs.
- Home/End keyboard controls move to the first/last filtered result; no-result state clears the active descendant and Enter cannot trigger navigation.
- Added tests for result announcements, Home/End selection, and empty-result safety. **Not executed**; browser/screen-reader validation pending.


## UX-07 modal isolation checkpoint (2026-11-29)

- Command palette keyboard focus now wraps through its focusable controls in either direction and redirects focus back if it escapes.
- While the palette is open, the app sidebar and main page are marked inert so background content is unavailable for keyboard interaction; these attributes are restored on close.
- Added tests for inert background state and focus-loop boundaries. **Not executed**; browser and assistive technology verification pending.


## UX-07 notification popover focus checkpoint (2026-11-29)

- Notifications popover now moves keyboard focus to its explicit close control when opened, so keyboard users can immediately interact with the surface or dismiss it.
- Closing through the close control restores focus to the notification trigger; Escape continues to restore focus, while outside-pointer dismissal does not steal focus from the outside target.
- Regression test updated to assert focus on open and restoration on close. **Not executed**; keyboard and browser behavior remain unverified.


## UX-07 route-change focus checkpoint (2026-11-29)

- When the pathname changes, the application closes transient shell surfaces and programmatically focuses the main content container to provide a clear keyboard/screen-reader context after navigation.
- Mobile drawer route changes suppress stale focus restoration to the drawer trigger so the new route's main content receives focus.
- Added a regression test for route-change focus. **Not executed**; runtime/browser validation remains pending.


## UX-08 workspace selector resilience checkpoint (2026-11-29)

- Workspace switch now requires the API response to confirm the exact requested workspace ID before updating local selection or refreshing the route. A malformed/mismatched success response is treated as an error and retains the prior selection.
- Selector feedback is associated to the select with `aria-describedby`; the status/error region has a stable ID. Retry action is explicitly named “Retry workspace loading.”
- Added regression coverage for mismatched switch response; existing membership-load retry test updated for the explicit button label.
- Source changes committed. **Tests not executed**; browser/runtime validation remains pending.


## UX-09 mutation error visibility checkpoint (2026-11-29)

- Fixed the Team page conditional: member/invitation content remains rendered after a mutation-level error; only a team-load failure hides the content. This preserves context and lets the user correct/retry without losing the form/list.
- Extended invitation failure regression test to assert the Members section and invitation email field remain available after a failed create request.
- Source and regression test committed. **Tests not executed**; browser validation pending.


## UX-09 profile avatar feedback integrity checkpoint (2026-11-29)

- Avatar upload success is now reported independently from signed-preview refresh. If the preview endpoint fails or returns invalid JSON after a successful upload, the UI accurately reports that the avatar was uploaded while its preview could not refresh; it no longer misreports the upload as failed.
- Added regression test for successful upload followed by malformed preview response.
- Source and test committed. **Tests not executed**; browser/runtime validation pending.


## UX-10 — Workspace settings stale-request protection (2026-11-29)

- Workspace settings loading now uses a request sequence guard and invalidates pending reads when the route effect is cleaned up. A delayed response for a previous workspace can no longer overwrite the current workspace form or clear its loading state.
- Added a regression test that changes the workspace route while the first request remains pending, then resolves the old request and asserts the current workspace remains displayed.
- Source and test committed. **Tests not executed**; browser/runtime validation pending.


## UX-11 — Team stale-request protection (2026-11-29)

- Team and invitation reads now use request sequence guards and workspace identity checks, preventing late responses from a prior workspace or retry from replacing current data or feedback.
- Route cleanup invalidates pending team/invitation reads. Workspace changes reset transient mutation feedback and busy state. Workspace params resolution is guarded against updates after unmount.
- Added regression coverage for delayed member and invitation responses from an old workspace arriving after the new workspace has loaded.
- Source and test committed. **Tests not executed**; browser/runtime validation pending.


## UX-12–UX-21 consolidated implementation checkpoint (2026-11-29)

This checkpoint consolidates the remaining UX work into one reviewable coverage matrix. Source implementation and regression tests were added where the current platform has real behavior. Planned AI surfaces remain explicitly non-functional placeholders; no runtime, workflow, integration, memory, or analytics behavior was fabricated.

- **UX-12 Team mutations:** workspace-scoped mutation sequence guards protect invite, role change, removal, revoke and resend. Stale responses and stale `finally` handlers cannot overwrite the new workspace's state. Tests cover mutation action outcomes and stale role update across a workspace switch.
- **UX-13 Dashboard reliability:** partial Supabase profile/membership/workspace read failures now surface a truthful alert with refresh action while allowing available summary content to render. No metrics are invented.
- **UX-14 Agent surfaces:** placeholder remains non-functional and clearly identifies the owning Phase 06.
- **UX-15 Workflow builder:** placeholder identifies Phase 10 and states no workflow is executed/saved.
- **UX-16 Integrations/tool surfaces:** placeholders remain explicit and phase-owned (Phase 09 or Phase 10 where appropriate); no fake connections.
- **UX-17 Memory/knowledge:** knowledge/document/research placeholders are phase-owned (Phase 08). There is no separate memory route in current navigation; no route was fabricated.
- **UX-18 Notifications/feedback:** disconnected notifications no longer imply the user is "all caught up"; the dialog states notification delivery is unavailable and exposes the message as a status.
- **UX-19 Responsive source pass:** overflow guards and mobile CTA/placeholder wrapping added; existing breakpoint rules cover 1100, 767, 430, 480 and 520px. Rendered viewport acceptance remains pending.
- **UX-20 Accessibility source pass:** status/alert semantics, explicit placeholder heading association, accessible status announcement for notifications and existing keyboard/focus regression tests reviewed. Automated axe and manual screen-reader/contrast checks remain pending.
- **UX-21 Full regression readiness:** added route phase-owner assertions and placeholder state tests; consolidated matrix created. CI, test execution and authenticated browser evidence remain required before calling the phase complete.

**Verification limitation:** GitHub source changes are committed. Vitest, TypeScript, lint, production build, Playwright, axe, rendered contrast, and responsive screenshots have not been executed in this session. See `PHASE05_1_UX12_UX21_COMPLETION_MATRIX.md` for the exact coverage and open verification gates.

# Phase 05.1 UX-01 — Route and State Inventory

**Status:** Source inventory completed; browser validation not yet performed.
**Branch:** `feat/ai-platform-foundation`
**Scope:** Existing frontend surfaces only. No backend feature duplication.

## Route inventory

| Route                                    | Surface                      | Current state / behavior                                                             | UX state requirements                                                                 | Owning phase                                      |
| ---------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `/app`                                   | Dashboard                    | Reads profile, active membership, workspace; shows verified values and roadmap copy  | Loading/error/empty workspace and profile fallback; never fabricate metrics           | Phase 05.1                                        |
| `/app/workspaces`                        | Workspace management         | Fetches memberships; switch/create organization                                      | Loading, empty, load error/retry, create validation, busy, success/error, switch busy | Phase 05.1                                        |
| `/app/workspaces/[workspaceId]/team`     | Team and invitations         | Fetches members/invitations; invite, role change, remove, revoke, resend             | Loading, member/invitation empty, errors, action busy, confirmations, success/error   | Phase 05.1                                        |
| `/app/workspaces/[workspaceId]/settings` | Workspace settings           | Fetches and edits workspace/organization fields                                      | Loading, fetch error/retry, validation, save busy, success/error                      | Phase 05.1                                        |
| `/app/profile`                           | Profile                      | Profile name, preferences JSON, avatar upload/removal                                | Loading, load error, save/upload/remove busy, validation, success/error               | Phase 05.1                                        |
| `/app/[module]`                          | Module placeholder           | Dynamic placeholder route uses navigation metadata; clearly states no implementation | Accurate planned label, no false CTA, accessible explanation                          | UX navigation clarity; backend phase owner below  |
| `/app/chat`                              | Chat placeholder             | Planned, not functional                                                              | Clearly marked planned; no simulated chat                                             | Phase 06                                          |
| `/app/models`                            | Model catalog placeholder    | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 06                                          |
| `/app/compare`                           | Model comparison placeholder | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 06                                          |
| `/app/agents`                            | Agent builder placeholder    | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 06                                          |
| `/app/agent-teams`                       | Multi-agent placeholder      | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 07                                          |
| `/app/workflows`                         | Workflow placeholder         | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 10                                          |
| `/app/knowledge`                         | Knowledge placeholder        | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 08                                          |
| `/app/documents`                         | Documents placeholder        | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 08                                          |
| `/app/research`                          | Research placeholder         | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 08/09 (capability boundary to be finalized) |
| `/app/coding`                            | Coding placeholder           | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 09                                          |
| `/app/approvals`                         | Approvals placeholder        | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 10                                          |
| `/app/integrations`                      | Integrations placeholder     | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 09                                          |
| `/app/activity`                          | Activity placeholder         | Planned, not functional                                                              | Clearly marked planned                                                                | Phase 12                                          |
| `/app/team`, `/app/settings`             | Navigation aliases           | Route metadata points to workspace management; verify redirect/behavior in browser   | Avoid broken route or misleading global scope                                         | Phase 05.1                                        |
| `/app/account-settings`                  | Account settings             | Navigation destination; source route implementation not verified in this audit       | Confirm route exists; otherwise replace with explicit placeholder/redirect            | Phase 05.1                                        |

## Global shell surfaces

- Navigation groups, breadcrumbs, active-route state, command palette, theme preference, account menu, notifications panel, mobile drawer and collapsed sidebar are implemented in the shell.
- Notification panel is explicitly empty and says notifications are not connected.
- Command palette includes navigation destinations; planned modules must remain clearly identified as planned.
- Theme modes: light, dark and system. Browser validation is outstanding.

## Shared interaction contract (UX-02)

All mutation/fetch surfaces should use consistent feedback:

1. **Loading:** announce with `aria-busy` or status text; don't show misleading empty state while loading.
2. **Empty:** describe what is empty and provide a relevant next action if one exists.
3. **Error:** visible error with `role="alert"`; retry when the operation is safely retryable.
4. **Success:** announce completion with `role="status"`; clear stale error feedback.
5. **Busy mutation:** disable the action that is in progress; prevent duplicate submits/actions.
6. **Validation:** associate field feedback with its control; retain user input.
7. **Destructive action:** confirm before removal/revocation and clearly label the target.
8. **Accessibility:** preserve keyboard focus, visible focus, labels and reduced-motion behavior.

Existing `.notice`, `.error`, and `.success` CSS classes are retained for compatibility. UX-02 adds semantic aliases rather than breaking legacy pages.

## Verification limitations

This inventory is based on source inspection of route metadata and selected page files. It is **not** proof of rendered behavior. Authenticated browser testing, screenshots at responsive breakpoints, keyboard checks and automated accessibility checks remain acceptance work in Phase 05.1.

## UX-02 implementation status (source checked after implementation)

| Surface                      | Implemented feedback and safeguards                                                                                                                       | Test coverage added                                |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Workspace list/create/switch | Loading, empty list, retry on list failure, separate action errors, create/switch busy guard                                                              | Loading, empty, retry, duplicate-create prevention |
| Profile                      | Loading/retry, JSON object validation, save/upload/remove busy guards, mutation success/error, avatar preview failure is non-blocking during initial load | Loading, retry, validation, save success           |
| Team/membership              | Loading/retry, empty members/invitations, invitation-load error, role/remove/revoke/resend busy guards, confirmations, action feedback                    | Loading/empty, member-load retry                   |
| Workspace settings           | Loading/retry, form only after data loaded, slug guidance, save busy/error/success                                                                        | Loading/retry, save success                        |

These are source-level changes and test files. **The tests have not yet been executed** because a local repository checkout/dependency environment is not available in this session. CI status is also not yet reported for the latest branch commit.

## UX-03 dashboard refresh (source checkpoint)

- Dashboard now separates **Available now** (workspace, profile, team/access) from **In development** (AI capabilities) so planned modules are not presented as live functionality.
- The team action links directly to the selected workspace's team route when that workspace is available; otherwise it directs the user to workspace selection/management.
- The planned-capabilities CTA is intentionally informational and targets an existing placeholder route. Copy explicitly warns that AI tool links are not active.
- Cards and section headings received responsive styling; the mobile CTA expands to full width.
- No fabricated task, agent, usage or activity metrics were introduced.
- **Verification pending:** source changes are committed, but the dashboard has not been rendered in an authenticated browser or run through test/lint/typecheck/build.

## UX-06 navigation status checkpoint

- Route metadata now declares each navigation destination as `available` or `planned`. Verified foundation links are dashboard, workspace management and profile; planned destinations are labelled rather than presented as active AI functionality.
- Expanded sidebar navigation shows a small **Planned** badge; the command palette's detail field carries the same status; collapsed links include planned status in their accessible label/title.
- This status metadata is a product UX hint only and does not change route authorization or backend feature availability.
- Added route metadata assertions and shell tests for badge visibility and collapsed accessible labels. **Tests are not executed yet.**
- Browser inspection is still needed for badge wrapping, compact tablet navigation, mobile drawer and keyboard/screen-reader experience.

## UX-04 team refinement checkpoint

- Member rows explicitly identify truncated values as **Member ID** because the current API does not provide a safe human display name/email. Joined date is shown only when the API returns it.
- Member and invitation retrieval are independent: invitation errors no longer hide a successfully loaded member list; invitations have their own retry action.
- Invitation feedback distinguishes successful delivery, email-not-configured development delivery, and reported delivery failure. Resend reports token rotation separately from email delivery.
- Role update success feedback and member removal confirmation remain explicit. Role controls are guarded during mutations; owner protections remain.
- Tests added for independent invitation retry, role update, and declined removal confirmation. **Not executed** in this environment.

## UX-04 workspace management refinement

- The workspace list now confirms the active workspace when available using a mobile-visible status badge and disables the current-workspace switch button.
- Active-workspace context failure is presented as a warning without hiding memberships or disabling switching.
- Switching shows a pending status and preserves the action after an API error; create-form slug guidance is associated with the field and stale errors clear during edits.
- Added focused source tests for active state, retry, switching failure, and duplicate create prevention; tests remain unexecuted.

## UX-05 profile refinement

- Profile fields are grouped into account information, preferences, and avatar sections with concise guidance.
- JSON preferences can be formatted without changing the schema; invalid JSON/non-object values remain rejected and correction clears stale feedback.
- Avatar preview failure displays a placeholder. Avatar path is not shown, removal confirmation is required, and upload feedback distinguishes storage success from preview refresh.
- Focused tests added; not executed.

## UX-07 app-shell accessibility checkpoint

- Icon-only sidebar links at tablet/collapsed widths now provide explicit accessible names and title text, including the **Planned** status for planned modules.
- Regression tests assert navigation naming and mobile drawer focus lifecycle (focus Close on open, return to trigger on Escape).
- Tests and responsive browser validation are still pending execution.

## UX-07 workspace selector recovery checkpoint

- Active workspace context failure no longer discards successful membership data; selector remains available with a warning and first available workspace fallback.
- Membership load errors disable selection and offer a retry; selector exposes busy state and guards duplicate switch submissions.
- Tests added for degraded mode and retry. **Not executed**; browser/responsive verification remains pending.

## UX-07 application-shell keyboard checkpoint (2026-11-29)

- Added a visible-on-focus **Skip to main content** link.
- Account menu moves focus to its first item when opened and returns focus to its trigger when dismissed with Escape.
- Notifications close action and Escape return focus to the notifications trigger.
- Command palette regression test verifies search focus on open and focus restoration to its trigger after Escape.
- Removed duplicate navigation title attribute while retaining explicit accessible names and planned-state titles.
- Added focused regression tests for skip link, account menu, notification close and command palette focus lifecycle.
- **Verification remains pending:** tests have been committed but not run; no authenticated browser, screen-reader, responsive, or CI evidence is available yet.

## Account settings follow-up — 2026-12-06

The owner identified the account settings placeholder in a running shell.
The candidate now implements this route with authenticated email display,
shared appearance controls, existing profile/recovery/workspace links and
POST sign-out. Update the historical row above only after browser evidence
on the new candidate is available. Email changes, MFA and live email
delivery remain outstanding; no new backend service is introduced.

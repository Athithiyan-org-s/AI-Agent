# Prompt Stage Checklist

Sequential implementation stages. Do not mark complete without exit evidence.

**Hand-off:** Phase 04 hosted Auth/email acceptance outstanding. Owner-approved Phase 05 sequencing exception. Vercel deferred.

| Stage | Workstream | Status | Exit condition |
|---|---|---|---|
| 00 | Repository audit | [x] Complete | Reports committed |
| 01 | Architecture | [x] Complete | ADR approval |
| 02 | Foundation | [x] Complete | CI verified |
| 03 | DB/security | [x] Complete | Hosted evidence documented |
| 04 | Auth/workspaces | [~] Partial | Hosted Auth URL/redirect, SMTP, Resend and live account/invitation acceptance outstanding |
| 05 | Shell/design system | [~] Partial — CI pending | Disposable confirmed test user, real login, workspace switch, sign-out, six responsive sizes, screenshots and axe scans added. Final SHA CI/evidence pending. See docs/PHASE05_IMPLEMENTATION.md. |
| 06 | Provider gateway | [ ] Not started | |
| 07 | Model Hub | [ ] Not started | |
| 08 | Chat | [ ] Not started | |
| 09 | Compare/routing | [ ] Not started | |
| 10 | Agent runtime | [ ] Not started | |
| 11 | Tools/approvals | [ ] Not started | |
| 12 | Knowledge/memory | [ ] Not started | |
| 13 | Multi-agent | [ ] Not started | |
| 14 | Workflow automation | [ ] Not started | |
| 15 | Productivity | [ ] Not started | |
| 16 | Creative media | [ ] Not started | |
| 17 | Local/hybrid AI | [ ] Not started | |
| 18 | Integrations/marketplace | [ ] Not started | |
| 19 | Organization/analytics/billing | [ ] Not started | |
| 20 | Desktop/mobile | [ ] Not started | |
| 21 | Production readiness | [ ] Not started | |

Legend: [x] verified complete; [~] partial; [ ] not started; [!] external blocker.

Keep progress/roadmap/checklist consistent; distinguish disposable CI from hosted Supabase; don't claim browser, accessibility, email or deployment results without evidence; respect approved deferrals.

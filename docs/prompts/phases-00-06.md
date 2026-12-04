# Prompts — Phases 00–06

## 00 Planning

Inspect repository, branches, files, dependencies, workflows and README. Do not assume empty. Evaluate web/desktop/mobile, AI gateway, agent runtime, workflow engine, workers, testing and deployment. Supabase is required. Create architecture diagrams, decision records, MVP, module boundaries, data flow, security plan, risk register and roadmap. Ask approval before implementation.

## 01 Foundation

After approval, adapt/init stack. Preserve existing files and CI. Configure package manager, structure, env validation, lint/format/type checks, logging/errors, routing, tests, scripts and setup docs. Verify build/test if environment allows.

## 02 Supabase

Configure environments, migrations, generated types, initial profile/workspace/member/preferences tables, RLS and storage policies, local/test workflow. Test tenant isolation. Never expose privileged keys.

## 03 Auth/Workspaces

Signup/sign-in/sign-out, verification, password recovery, sessions, profile/avatar/preferences, personal and organization workspaces, invitations, membership, roles, switching and route guards. Enforce server-side and RLS. Test cross-tenant denial.

## 04 UI Shell

Responsive premium design system, tokens, typography, reusable controls, sidebar/topbar, workspace selector, user menu, command palette, navigation, mobile shell, accessibility and loading/error/empty states. Avoid dead module screens.

## 05 Dashboard

Use real backend data for quick actions, chats, model favorites, agent/workflow activity, docs/knowledge, usage/cost, provider health, approvals and activity. No fake metrics. Test actions and states.

## 06 Provider Engine

Adapter contract, server-side credential setup/validation, health, discovery where supported, streaming, tool calls, embeddings/capability hooks, normalized errors, retry/rate limits, usage/pricing. Begin with a small real-tested set and custom OpenAI-compatible endpoint. Mock and integration tests; never claim untested providers.


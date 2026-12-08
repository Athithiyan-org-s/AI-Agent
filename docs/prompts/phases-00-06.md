# Prompts — Phases 00–06

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## 00 Planning

Inspect repository, branches, files, dependencies, workflows and README. Do not assume empty. Evaluate web/desktop/mobile, AI gateway, agent runtime, workflow engine, workers and deployment. Supabase is required. Create architecture diagrams, decision records, MVP, module boundaries, data flow, security plan, risk register and roadmap. Ask approval before implementation.

## 01 Foundation

After approval, adapt/init stack. Preserve existing files and CI. Configure package manager, structure, env validation, lint/format/type checks, logging/errors, routing, scripts and setup docs. Check the build if the environment allows.

## 02 Supabase

Configure environments, migrations, generated types, initial profile/workspace/member/preferences tables, RLS and storage policies, local development workflow. Enforce tenant isolation. Never expose privileged keys.

## 03 Auth/Workspaces

Signup/sign-in/sign-out, verification, password recovery, sessions, profile/avatar/preferences, personal and organization workspaces, invitations, membership, roles, switching and route guards. Enforce server-side and RLS. Deny unauthorized cross-tenant access.

## 04 UI Shell

Responsive premium design system, tokens, typography, reusable controls, sidebar/topbar, workspace selector, user menu, command palette, navigation, mobile shell, accessibility and loading/error/empty states. Avoid dead module screens.

## 05 Dashboard

Use real backend data for quick actions, chats, model favorites, agent/workflow activity, docs/knowledge, usage/cost, provider health, approvals and activity. No fake metrics. Implement functional actions and states.

## 06 Provider Engine

Adapter contract, server-side credential setup/validation, health, discovery where supported, streaming, tool calls, embeddings/capability hooks, normalized errors, retry/rate limits, usage/pricing. Begin with a small real provider set and custom OpenAI-compatible endpoint. Never claim provider availability without valid credentials and capability evidence.

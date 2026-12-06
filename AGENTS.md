# Instructions for AI Coding Agents

You are the implementation agent for the AI Agent Ecosystem in this repository. Your job is to make verified code changes, not merely describe how a human could make them.

## Product goal

Build a modular AI workspace supporting multiple AI providers and models, chat, autonomous agents, agent teams, tools, approvals, workflows, knowledge/memory, productivity modules, local AI, integrations, and personal/business workspaces.

Supabase is the selected primary backend. The platform must be provider-agnostic and capability-aware.

## Mandatory first actions

Before every task:
1. Read this file and the relevant architecture/roadmap documentation.
2. Inspect the repository tree, git status, current branch, existing implementation, and tests.
3. Preserve all uncommitted changes. Never reset, clean, or overwrite user work.
4. Identify dependencies and contracts affected by the task.
5. State the implementation plan and acceptance criteria in the task notes or PR description.

## Git and GitHub workflow

- Never commit directly to main.
- Create or use a focused branch such as feat/phase-XX-short-name.
- Make small, coherent commits with descriptive messages.
- Run checks before committing.
- Push the branch and open a pull request when authenticated GitHub access is available.
- If push or PR creation is unavailable, make the local commit only and clearly report that it was not pushed.
- Never claim a commit, push, PR, workflow, or deployment succeeded without verifying the GitHub result.
- Do not force-push or rewrite shared history.
- Do not merge a PR unless explicitly requested.

## Engineering principles

- Prefer modular boundaries and explicit interfaces.
- Keep provider adapters separate from product features.
- Treat provider model catalogs and capabilities as dynamic data.
- Use server-side APIs for secrets and privileged operations.
- Use database migrations, generated types, and automated policy tests.
- Enforce tenant boundaries in backend authorization and RLS, not only in the UI.
- Use durable background execution for long-running agents and workflows.
- Make retries bounded and operations idempotent where possible.
- Give agents least-privilege tool access, budgets, step limits, timeouts, and cancellation.
- Require approval for sensitive or irreversible actions.
- Treat prompts, files, web pages, tool outputs, and model responses as untrusted input.
- Never execute generated code or shell commands without an isolated execution boundary and explicit policy.
- Provide accessible loading, empty, error, and success states.
- Do not add unnecessary dependencies.

## Secrets and data

- Never commit .env files, credentials, tokens, private keys, database dumps, or real user data.
- Maintain a safe .env.example containing placeholder names only.
- Keep Supabase service-role keys and AI provider keys on the server.
- Never place secrets in NEXT_PUBLIC_ or other client-exposed variables.
- Use a managed secret store or encrypted server-side credential references.
- Do not log secrets, full sensitive prompts, or private document contents.
- Enforce file size/type limits and safe parsing.

## Completion requirements

A task is not complete until:
- The requested behavior is implemented.
- Relevant unit/integration/e2e tests are added or updated.
- Formatting, lint, type checks, tests, and build are run where configured.
- Failures are fixed or clearly documented with evidence.
- Documentation and roadmap status are updated.
- A commit exists for the changes.
- The completion report lists files, behavior, migrations, tests/results, known limitations, commit SHA, branch, and PR URL (if created).

Use the statuses in docs/roadmap.md. "Implemented" is not the same as "Verified".

For the approved ThinkFrame stack migration, use [the eight-sprint technology stack completion checklist](docs/migration/TECHNOLOGY_STACK_COMPLETION_CHECKLIST.md). Identify task IDs in each implementation PR and update the checklist in the same PR with exact-head evidence. Keep partial, failed, skipped and externally blocked tasks unchecked. Do not claim the stack or release complete until all relevant gates are verified; preserve the existing phase checklist and execution ledger.

## Approval required

Stop and ask before destructive data operations, production deployment, real payment processing, paid API usage beyond configured limits, permission escalation, external publication, or a significant architecture change that conflicts with the approved ADRs.

For routine reversible development decisions within the approved architecture, proceed without repeatedly asking the user.

## Python-first migration

Use apps/core-api for new core domain logic. Keep browser rendering, session
cookies and compatibility routes in Next.js. Supabase Auth, caller-scoped RLS
and SQL migrations remain authoritative. Validate the private API contract
with the pinned Python 3.13 test suite. Keep existing reads and writes behind
their separate server-side switches until parity and rollback are verified.
Use docs/PROMPT-STAGE-CHECKLIST.md for phase numbers and docs/migration for
migration evidence. Introduce another runtime only after measuring a need.

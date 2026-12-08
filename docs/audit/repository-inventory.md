# Phase 00 Repository Inventory

**Audit date:** 2026-11-28  
**Scope:** GitHub remote inspection through authenticated repository tools. A local checkout, filesystem tree command, and local `git status` were not available; therefore local working-tree cleanliness and installed/runtime state are **not verified**.

## Repository and Git facts

- Repository: `Athithiyan-org-s/AI-Agent`
- Default branch: `main`
- Audit branch: `feat/ai-platform-foundation` (exists)
- PR #1: open, draft, base `main`, head `feat/ai-platform-foundation`; not merged.
- PR head observed: `a46774c67a04b068ad6caba3c34ea41c6923c0ec`
- PR base observed: `155b243a5d7ce7fbe8d835f29a1688970c63069c`
- PR describes one foundation commit and 12 changed files; no application implementation is claimed.
- No force push, merge, or main-branch write is part of this audit.

## Files directly inspected

- `AGENTS.md`
- `README.md`
- `docs/architecture/overview.md`
- `docs/architecture/data-model.md`
- `docs/ROADMAP.md`
- `docs/security/threat-model.md`
- `docs/prompts/MASTER.md`
- `.github/workflows/test-both-runners.yml`

The expected `docs/PROGRESS.md` was absent on the inspected foundation branch and is created in this audit.

## Repository structure (verified paths; not a complete tree listing)

- Root: README, AGENTS, safe environment template, PR template.
- `docs/architecture/`: overview and logical data-model plan.
- `docs/security/`: initial threat model.
- `docs/prompts/`: master prompt and phase prompt packs (00–21).
- `.github/workflows/`: runner test workflow.
- `docs/audit/`: introduced by Phase 00.

A complete file tree was not retrievable with the available GitHub connector. This inventory intentionally distinguishes confirmed files from inferred folders.

## CI workflow preservation

`.github/workflows/test-both-runners.yml` was read. It defines:

- GitHub-hosted Ubuntu job.
- Self-hosted Debian ARM64 job using labels `self-hosted`, `Linux`, `ARM64`.
- Manual dispatch and push-to-main triggers.

No changes are made to this workflow. It is a runner smoke test, not application CI: it does not install dependencies or run lint, type-check, tests, build, migrations, or security checks.

## Environment/configuration

A safe environment template was inspected in the PR diff. It lists Supabase URL/anon/service-role variables, credential-encryption key placeholder, provider keys (OpenAI, Anthropic, Gemini, OpenRouter), local endpoints (Ollama/LM Studio), worker DB/Redis placeholders, and log level. No secret values were requested or inspected.

## Inspection limitations

- Remote API inspection cannot determine local uncommitted changes or local branch checkout state.
- Full repository tree, package/dependency manifests, test files, deployment files, and all workflow files could not be enumerated with the available connector.
- A file fetch returning 404 is evidence of absence at that path/ref only; it is not a complete tree proof.
- CI runner health, deployment status, and live Supabase/provider access were not tested.

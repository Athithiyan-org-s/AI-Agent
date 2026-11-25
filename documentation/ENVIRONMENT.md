# NEXORA AI Development Environment

## 1. Isolation rule

Keep this project in its own directory, for example:

`D:\AI-Projects\NEXORA-AI`

Do not reuse another project's virtual environment, node_modules, .env files, database, Redis instance, Docker volumes or project configuration. Do not change global PATH, system environment variables, firewall settings or other projects as part of this setup.

## 2. Required tools

Install independently:
- Git for Windows.
- Node.js LTS.
- Python supported by the selected FastAPI dependencies.
- Visual Studio Code.
- Antigravity, if used as the AI-assisted editor.
- Codex extension or CLI, installed and authenticated separately.

Record actual installed versions during setup.

## 3. Suggested local ports

Proposed defaults, subject to availability:
- Next.js: 3001
- FastAPI: 8001
- Redis: isolated container mapping, bound to localhost only

Check port conflicts before starting services. Do not terminate unrelated processes to free a port without approval.

## 4. Environment files

Commit only .env.example with blank placeholders. Keep actual local secrets in ignored local environment files or a secrets manager.

Never commit Supabase secret/service-role keys, provider keys, database passwords, OAuth secrets, signing keys or real user data. Never prefix privileged keys with NEXT_PUBLIC_.

## 5. Supabase project

Use only the dedicated NEXORA AI Supabase project. Before schema changes:
1. Confirm project identity and environment.
2. Review current Supabase documentation and changelog.
3. Design migrations and RLS policies.
4. Review SQL before execution.
5. Test access boundaries.
6. Record migration history and rollback considerations.

Do not alter another Supabase project or create a local PostgreSQL server unless a specific need is approved.

## 6. Redis

Use a dedicated project-specific Redis instance/container with its own name, network and volume if persistence is required. Bind local access to localhost. Do not connect to another project's Redis.

## 7. Git

Use feature branches for implementation. Review git status and diffs before commits. Keep secrets and generated files ignored. Do not force-push or rewrite shared history.

## 8. Verification checklist

- [ ] Confirm project folder is isolated.
- [ ] Record tool versions.
- [ ] Confirm ports are available.
- [ ] Confirm Supabase project identity.
- [ ] Create local environment from blank template.
- [ ] Verify no secrets are tracked by Git.
- [ ] Verify no other project or database was modified.

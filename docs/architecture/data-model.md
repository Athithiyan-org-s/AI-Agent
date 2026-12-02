# Data Model Plan and Implemented Foundation

Owner-approved 2026-11-28. This document distinguishes the Phase 03 foundation from future logical entities.

## Implemented in Phase 03

- `public.profiles`: auth.users-backed profile/preferences.
- `public.organizations`: creator, name and unique slug.
- `public.workspaces`: personal and organization workspaces.
- `public.workspace_members`: roles, membership status, joined timestamp.
- `public.invitations`: normalized invited email, role, token digest, expiry/status and inviter.
- Private helper functions, RLS, timestamp triggers, owner-membership trigger, secure invitation-acceptance RPC.
- Private `workspace-files` storage bucket and workspace-path RLS policies.

See the SQL migration files for constraints, indexes, exact policies and triggers. Current tables are not the full product schema.

## Future logical model (not migrated)

### AI

providers, provider_connections (secret reference only), models, model pricing snapshots, routing policies.

### Chat

conversations, messages, message attachments, tool calls, usage.

### Agents

agents, immutable versions, executions, steps, scoped memories, schedules.

### Tools and governance

tool catalog, permissions, approval requests, audit events.

### Knowledge

collections, sources, documents, chunks/embeddings, retrieval events.

### Automation

workflows, versions, triggers, executions, node executions.

### Integrations

integration catalog, workspace integrations, sync jobs.

### Billing and analytics

plans, subscriptions, usage events, budgets.

## Conventions

UUID identifiers; foreign keys; explicit delete semantics; timestamps; indexes for RLS/join filters; workspace scope where practical; immutable versions; credentials kept out of public tables. Tenant IDs supplied by clients must be validated against membership. All future exposed tables require RLS and positive/negative tenant tests.

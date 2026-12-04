# Supabase Database Plan

Supabase PostgreSQL is the primary data store. Use migrations, generated types, constraints, indexes, and RLS tests.

## Proposed schema domains

- public: profiles, organizations, workspaces, workspace_members, invitations, preferences
- ai: providers, provider_connections, models, model_capabilities, routing_policies
- chat: conversations, messages, attachments, message_runs, usage_records
- agents: agents, agent_versions, agent_runs, run_steps, agent_memories, tasks
- tools: tool_definitions, tool_permissions, tool_runs
- governance: approval_requests, audit_events, policy_rules
- automation: workflows, workflow_versions, nodes, edges, runs, run_steps, triggers
- knowledge: collections, documents, chunks, ingestion_jobs, embeddings
- integrations: integrations, connections, credential_references, sync_jobs
- analytics/billing: usage_aggregates, budgets, budget_events, subscriptions, invoices (as approved)

## Requirements

UUIDs, foreign keys, constraints, timestamps, indexes for workspace/owner/status/time, explicit retention/deletion policy, tenant-aware storage paths and policies. Do not store raw provider secrets in ordinary tables; use a secure secret store and DB references. RLS on every exposed table. Policies must verify membership, not trust client workspace IDs. Vector retrieval must apply access-scope filters before returning results. Audit sensitive changes/access.

## Migration workflow

Write migration → review → apply in local/test → generate types → test RLS → integration test → document rollback/recovery. Start with identity/workspace tables, then add schemas as features are implemented rather than creating every future table prematurely.


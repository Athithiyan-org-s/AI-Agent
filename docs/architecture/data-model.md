# Data Model Plan

This is a logical model, not a ready-to-run migration. Phase implementation must convert it into reviewed PostgreSQL migrations with constraints, indexes, generated types, RLS policies, and tests.

## Global conventions

- Use UUID primary keys for application entities.
- Use created_at and updated_at timestamps where applicable.
- Record workspace_id on tenant-owned records where practical.
- Use foreign keys and explicit delete behavior.
- Add indexes for common filters, joins, and ordering.
- Prefer immutable version records for agents and workflows.
- Store provider secrets outside ordinary application tables; persist only encrypted credential references/metadata.
- Use auth.users as the authentication identity source.
- Never trust workspace_id or user_id supplied by the client without authorization checks.

## Logical schemas and entities

### public — identity and tenancy
- profiles: user_id, display_name, avatar_path, preferences
- organizations: name, slug, created_by
- workspaces: organization_id nullable, name, kind, created_by
- workspace_members: workspace_id, user_id, role, status
- invitations: workspace_id, invited_email, role, token_hash, expires_at
- user_preferences: user_id, preference_key, preference_value

### ai — providers and models
- providers: provider_key, display_name, adapter_key, status, capabilities_metadata
- provider_connections: workspace_id, provider_id, credential_reference, connection_status, last_validated_at
- models: provider_id, provider_model_id, display_name, description, capability_metadata, context_window, status
- model_pricing_snapshots: model_id, effective_at, input_rate, output_rate, currency, source
- routing_policies: workspace_id, name, rules_json, enabled

### chat — conversations
- conversations: workspace_id, created_by, title, pinned_at, archived_at, selected_model_id
- messages: conversation_id, parent_message_id, role, content, content_format, status, model_id, metadata
- message_attachments: message_id, storage_path, mime_type, size_bytes, processing_status
- tool_calls: message_id, tool_id, arguments_redacted, result_reference, status
- message_usage: message_id, provider_id, model_id, input_tokens, output_tokens, cost_amount, currency

### agents — agents and executions
- agents: workspace_id, owner_id, name, description, visibility, current_version_id, status
- agent_versions: agent_id, version_number, instructions, model_id, tool_policy, knowledge_scope, memory_policy, budgets, step_limits
- agent_executions: workspace_id, agent_version_id, requested_by, objective, status, started_at, completed_at, budget_snapshot
- agent_steps: execution_id, sequence_number, step_type, status, input_reference, output_reference, duration_ms, error_code
- agent_memories: workspace_id, agent_id, memory_type, content_reference, embedding_id, retention_policy
- agent_schedules: agent_id, schedule_expression, enabled, next_run_at

### tools and governance
- tools: tool_key, name, version, input_schema, output_schema, risk_level, handler_key, enabled
- agent_tool_permissions: agent_version_id, tool_id, permission_config
- approval_requests: workspace_id, requested_by, execution_id, tool_id, action_summary, parameters_redacted, risk_level, status, expires_at, decided_by, decided_at
- audit_events: workspace_id, actor_id, action, resource_type, resource_id, metadata_redacted, occurred_at

### knowledge
- knowledge_collections: workspace_id, name, description, visibility
- knowledge_sources: collection_id, source_type, source_uri, status, owner_id
- documents: source_id, storage_path, filename, mime_type, size_bytes, checksum, processing_status
- document_chunks: document_id, chunk_index, content, metadata, embedding
- retrieval_events: workspace_id, actor_id, query_reference, source_chunk_ids, created_at

### automation
- workflows: workspace_id, owner_id, name, description, status, current_version_id
- workflow_versions: workflow_id, version_number, definition_json, published_at
- workflow_triggers: workflow_version_id, trigger_type, configuration
- workflow_executions: workspace_id, workflow_version_id, status, started_at, completed_at
- workflow_node_executions: execution_id, node_key, status, attempt, input_reference, output_reference, error_code

### integrations
- integrations: integration_key, name, category, auth_type, enabled
- workspace_integrations: workspace_id, integration_id, credential_reference, status, granted_scopes
- integration_sync_jobs: workspace_integration_id, status, cursor_reference, scheduled_at

### billing and analytics
- plans: plan_key, name, entitlements
- subscriptions: workspace_id, plan_id, status, billing_reference
- usage_events: workspace_id, actor_id, provider_id, model_id, agent_execution_id, workflow_execution_id, metric_type, quantity, cost_amount, occurred_at
- budgets: workspace_id, scope_type, scope_id, limit_amount, currency, period, alert_thresholds

## RLS requirements

- Enable RLS on every exposed tenant-owned table.
- Define explicit SELECT, INSERT, UPDATE, and DELETE policies only where needed.
- Validate membership and role on every workspace operation.
- Keep service-role access limited to trusted server components.
- Do not create permissive policies such as USING (true) for tenant data.
- Add tests for cross-user and cross-workspace access.
- Storage bucket policies must enforce the same ownership/workspace boundary.
- Test indirect access through joins, RPCs, views, and storage object paths.

## Sensitive data

Do not store raw provider keys, OAuth refresh tokens, or other secrets in these tables. Use a secrets manager or encrypted server-side vault. Never expose secrets through generated client types, realtime payloads, logs, or error responses.

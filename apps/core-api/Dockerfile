FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt requirements-agent-sdk.txt requirements-redis.txt requirements-langgraph.txt ./
ARG INCLUDE_LANGGRAPH=false
ARG INCLUDE_REDIS=false
ARG INCLUDE_AGENT_SDK=false
RUN python -m pip install --no-cache-dir -r requirements.txt && python -m pip check
RUN if [ "$INCLUDE_AGENT_SDK" = "true" ]; then python -m pip install --no-cache-dir -r requirements-agent-sdk.txt; fi
RUN if [ "$INCLUDE_REDIS" = "true" ]; then python -m pip install --no-cache-dir -r requirements-redis.txt; fi
RUN if [ "$INCLUDE_LANGGRAPH" = "true" ]; then python -m pip install --no-cache-dir -r requirements-langgraph.txt; fi
COPY worker_observability.py ops_dashboard.py worker_secret.py run_events.py main.py runtime_metrics.py mutations.py workspaces.py provider_catalog.py catalog_support.py catalog_routes.py openrouter_catalog.py gemini_catalog.py provider_contracts.py provider_gateway.py provider_stream.py execution_policy.py model_hub.py dashboard.py provider_retry.py provider_routing.py provider_health.py provider_health_store.py provider_runtime.py deepseek_catalog.py catalog_vault.py organization_activity.py usage.py model_hub_api.py durable_worker.py redis_coordination.py tool_registry.py tool_api.py approval_api.py workflow_api.py workflow_schedule_api.py workflow_runtime.py workflow_worker.py local_inference.py local_token_stream.py local_tasks.py local_api.py local_run_contracts.py local_run_api.py local_run_worker.py local_agent.py offline_api.py offline_contracts.py offline_handlers.py model_comparison.py knowledge_ingestion.py knowledge_api.py knowledge_worker.py semantic_embeddings.py semantic_worker.py agent_plan.py agent_engine.py agent_graph.py agent_sdk.py agent_runtime.py agent_api.py runtime_vault.py gemini_runtime.py gemini_live_worker.py gemini_chat_contracts.py gemini_chat_api.py gemini_agent.py gemini_context.py knowledge_context.py gemini_chat_worker.py gemini_byok.py account_data.py invitation_service.py ./
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
USER 65532:65532
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log", "--no-proxy-headers"]

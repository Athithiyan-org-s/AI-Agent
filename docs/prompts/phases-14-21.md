# Prompts — Phases 14–21

Phase execution policy: implement Phases 00–21 sequentially without mandatory phase-level testing. Do not require new test suites, test execution, coverage targets, regression runs, or CI test success before the next implementation phase. Record actual functional implementation, missing features, and limitations; defer formal QA and release verification to a separate, explicitly authorized activity. Existing tests, CI workflows, required merge/release checks, security controls, and historical evidence remain intact. Never report unperformed verification as passed.

## 14 Workflows

Visual nodes for triggers/schedules/webhooks, AI/model/agent/team, search/HTTP, conditions/switch/loops, transforms/code/files/database, approval/notification/output. Validate; draft/version/publish. Durable backend runtime with retry, timeout, cancellation, idempotency, logs and recovery. No fake execution.

## 15 Productivity

Research with sources/verification/citations/reports; coding with repo analysis/generation/debug/review/refactor/tests; documents with writing/summarize/translate/analyze/export; data with CSV/Excel/cleaning/SQL/statistics/charts. Reuse shared services; real data.

## 16 Creative/Audio/Video

Image generation/editing, transcription/speech/audio analysis, video understanding/summarization/transcription/generation only where supported. Projects/assets/history/prompts/exports/capability status/cost. Do not present unsupported features as functional.

## 17 Local AI

Ollama, LM Studio, vLLM and compatible endpoints: connection validation, discovery, health, configuration and resource data where available. Cloud/local/hybrid, privacy-only, cost/quality/latency/task routing. Clearly show disconnected states. Local gateway is separate from Supabase.

## 18 Integrations/Marketplace

Secure OAuth connectors, scopes, sync/logs/disconnect. Candidates GitHub, Google Drive/Gmail/Calendar, Slack/Discord, Microsoft 365, Notion, Jira, Linear, Dropbox, webhooks/custom APIs. Marketplace agents/tools/skills/workflows with provenance, versioning, permission review, validation and sandboxing.

## 19 Business/Analytics

Organizations, invitations, roles, shared assets, audit, real usage analytics, budgets/alerts. Billing only after design review. Tenant isolation.

## 20 Desktop/Mobile

Approved frameworks, shared contracts. Desktop local files/system integration only with permissions. Mobile camera/files/voice/push approvals. Implement build configuration; do not claim platform support without verification.

## 21 Security/Production

Audit auth/RLS/tenant isolation/secrets/OAuth/files/storage/provider calls/execution/sandbox/SSRF/prompt injection/rate limits/budgets/audit/monitoring/backup/recovery/deployment. Implement protections against unauthorized access, leakage, privilege escalation, malicious inputs, unbounded loops and secret exposure. Fix critical/high findings and produce release checklist. No unverified production-ready claim.

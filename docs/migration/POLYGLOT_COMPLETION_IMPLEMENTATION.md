# Polyglot implementation continuation

This ledger records source delivery, not verification. The existing 59-task acceptance checklist is unchanged. No hosted operations, paid AI execution, manual tests, CI checks, merges or deployments are authorized.

## S3-01/S3-02/S3-03/S3-04: versioned private gRPC transport

- Versioned protobuf CoreTransport contract with generated Go and Python stubs at image build time; bounded streaming frames preserve HTTP status and caller bearer, including existing SSE snapshots.
- Alternate Go gRPC build and Python private bridge use mutual TLS, fixed loopback, explicit route allowlists and independent Python authorization. No credential/internal routes, automatic application retry, or transport fallback after a failed call.
- The HTTP gateway remains default; optional HTTPS listener uses operator-provisioned certificate/key, still loopback. Runtime certificates must be issued outside the repository, client CN thinkframe-gateway, server SAN thinkframe-core. Mount private keys read-only for UID 65532. Enable flags on both sides only in an authorized environment.
- Dockerfiles use root build context; `docker build -f services/api-gateway/Dockerfile.grpc .` and `docker build -f apps/core-api/Dockerfile.grpc .` are implementation packaging commands, not executed. Exact transitive dependency locks and cert provisioning remain outstanding. No generated files or validation artifacts claimed.

Acceptance: same caller-scoped HTTP domain semantics over protobuf, bounded stream and cancellation, mTLS denial of wrong identity, opt-in writes, no silent fallback. Pending environment acceptance and ingress activation.

## S4-01/S4-02/S4-03/S4-04/S4-05, S5-02: Rust and Redis

- Redis wake-up hints follow confirmed SQL queue submissions. The same durable worker uses bounded waits; Redis loss, eviction, duplicate/missing hints and restarts return to PostgreSQL polling. No IDs, tokens, prompts, authority, or results go into Redis. Unix socket only, environment namespace, bounded memory, no persistent queue.
- Rust tool sandbox provides real text statistics, SHA-256 and JSON object keys over a length-bounded Unix socket. No arbitrary shell, code evaluation, host filesystem reads, external connections, or provider keys. The caller-scoped Python API verifies active workspace membership before and after every call; Go HTTP and gRPC allowlist it only with writes enabled. The same registry is callable from authorized server-side agent/tool code.
- Optional Compose overlay launches both with network disabled, non-root UID, read-only root, resource limits and dedicated sockets. Provision each host socket directory as mode 0700 for UID 65532; no unrelated mounts. Enable coordination/tools flags explicitly, use `docker compose -f compose.yaml -f compose.coordination.yaml --profile coordination --profile tools up` only after environment authorization. No Docker socket or privileged container.
- This is a narrow, useful sandbox implementation, not arbitrary-code isolation. Typed high-impact tools, durable exact-action approvals/audit and broader workflow integration remain outstanding. Redis distributed cache beyond coordination, lockfiles, and runtime validation remain outstanding. Neither component was installed or started.

## S5-01/S5-05, S6-01 through S6-05: graph orchestration, local inference and training

- The custom agent engine now delegates step scheduling to optional LangGraph StateGraph. The same execution callback retains model/credential binding, budgets, durable fenced persistence, authorization and cancellation. The default driver preserves existing behavior; no fallback after graph failure. Existing persisted agent steps are the authoritative records; graph checkpoint resume and live multi-agent product integration are still pending.
- A real private C++ llama.cpp server build uses a pinned upstream b11199 tag (commit prefix 86a24a1). A native C++ GGUF guard validates magic, size and the operator-provided SHA-256 before startup. CPU is default; a separate CUDA build uses GGML_CUDA with operator-specified GPU architecture. Fixed loopback, API token file, read-only model, bounded context, no hosted provider fallback or tool execution. The Python adapter exposes a separate caller-authorized local chat API; it does not route via Gemini or bypass free-only hosted policy. Local inference is disabled by default. Go ingress intentionally does not expose this longer-running route yet.
- PyTorch/Transformers training CLI supports local supervised classification and causal-LM fine-tuning, explicit dataset approval/digest, bounded data/epochs/batches/model size, CPU or opt-in CUDA, local safetensors, aggregate holdout metrics and artifact hashes. No automatic model download, telemetry, promotion or external publication. CPU training image included. GPU training requires separately provisioned compatible PyTorch/CUDA environment.
- Local AI Compose profiles are opt-in. Set the approved model digest, GGUF and token-file paths; enable local inference only on a dedicated authorized environment. The local model host-network path is for local development, not a network sandbox or production ingress. Use a compatible CUDA host/image only if the hardware supports it. No model weights, data, CUDA hardware or credentials were provisioned, no dependencies installed, and no code was run. Dependency locks, artifact pinning by full immutable digest, actual resource acceptance, production isolation, model registry/promotion and local chat UI/durable integration remain outstanding.

## S7-01 through S7-04: native clients

- Tauri/Rust desktop with a bundled TypeScript launcher and restricted same-origin web workspace. Explicit operator configuration, local-only bridge, no remote capabilities or arbitrary shell/filesystem, and denied popups.
- Swift/SwiftUI Apple and Kotlin/Jetpack Compose Android applications implement real email/password authentication against the configured Supabase project using a publishable key, secure token storage, refresh/sign-out, caller-scoped workspace list and optional local chat. HTTPS only, no redirect following or privileged/provider key.
- Go HTTP and private gRPC add a separately gated local chat path with bounded deadlines; the active ingress remains local. Native devices require an approved reachable HTTPS environment. Build/config instructions in native/README.md.
- Full native feature parity (Gemini chat/history, approvals, push, files, voice, offline drafts and updates), package locks, generated platform project/wrapper, signing and device/platform acceptance remain pending. No platform builds, installs or publication were performed.

## S8-01/S8-02/S8-04: infrastructure, backup and observability

Terraform/HCL now defines actual local Docker resources for isolated development/staging hosts, with immutable image references, non-root/read-only containers, explicit environment workspace, default stopped services, local loopback, network-disabled Redis/tools and mounted secret-file references (not secret contents in state). No cloud provider was selected. Optional gRPC/mTLS and metrics Compose overlays complete the local profile wiring. The encrypted PostgreSQL logical-backup script and recovery runbook are operator-invoked only; managed Supabase, Storage, Auth and Vault backup/restore still require separately approved infrastructure.

Core and gateway provide private redacted metrics; workers emit aggregate outcome logs. Runbook documents rollback and incident response. No scraper or external alert delivery configured, no Terraform init/plan/apply, no backup, no deployments and no CI/validation run. Existing workflows are preserved. Cloud network/state/secret-store provisioning, signed artifact locks, automated release acceptance and production activation are outstanding.

## S5-03/S5-05/S5-06: durable workflow and semantic reindex integration

Caller-owned ordered tool DAGs now have immutable persisted definitions, bounded SQL submission quotas, idempotent identity, read/cancel operations, and a dedicated worker using the same PostgreSQL lease/fence and Redis wake-up mechanism. The worker reauthorizes each fixed pure Rust tool invocation and stores bounded terminal output; retries can only replay pure deterministic tools. `POST /v1/workflows` accepts submit/read/cancel commands. Opt-in Compose overlay keeps the service identity out of the caller API. No arbitrary tools, side effects, cron, webhooks, multi-agent collaboration or full designer UI are claimed.

Semantic reindex accepts an existing caller-owned document and new job ID via `POST /v1/knowledge` (operation reindex). SQL serializes overlapping document work, bounds new jobs, and reuses atomic vector/terminal commit, leaving old content intact. Do not run mixed offline/semantic worker modes for the same queue. Both migrations are source only and have not been applied. No tests, CI or runtime operations were executed.

### Python web integration

Added workspace-scoped workflow composition (ordered typed JSON nodes), recent durable history, status/results and confirmed cancellation; semantic reindex controls; and separate local model prompt/result UI. All output is escaped, mutations reuse CSRF-protected forms, and the core independently authorizes requests. New workflow history RPC is caller scoped and limited to ten runs. Compose flags enable matching Python web modules; no runtime activation. Local AI is explicit, not a Gemini fallback, and remains single-turn. These new surfaces do not claim retained Next.js or native feature parity. No testing, CI inspection or migration application.

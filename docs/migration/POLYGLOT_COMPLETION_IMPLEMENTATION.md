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

# Polyglot implementation continuation

This ledger records source delivery, not verification. The existing 59-task acceptance checklist is unchanged. No hosted operations, paid AI execution, manual tests, CI checks, merges or deployments are authorized.

## S3-01/S3-02/S3-03/S3-04: versioned private gRPC transport

- Versioned protobuf CoreTransport contract with generated Go and Python stubs at image build time; bounded streaming frames preserve HTTP status and caller bearer, including existing SSE snapshots.
- Alternate Go gRPC build and Python private bridge use mutual TLS, fixed loopback, explicit route allowlists and independent Python authorization. No credential/internal routes, automatic application retry, or transport fallback after a failed call.
- The HTTP gateway remains default; optional HTTPS listener uses operator-provisioned certificate/key, still loopback. Runtime certificates must be issued outside the repository, client CN thinkframe-gateway, server SAN thinkframe-core. Mount private keys read-only for UID 65532. Enable flags on both sides only in an authorized environment.
- Dockerfiles use root build context; `docker build -f services/api-gateway/Dockerfile.grpc .` and `docker build -f apps/core-api/Dockerfile.grpc .` are implementation packaging commands, not executed. Exact transitive dependency locks and cert provisioning remain outstanding. No generated files or validation artifacts claimed.

Acceptance: same caller-scoped HTTP domain semantics over protobuf, bounded stream and cancellation, mTLS denial of wrong identity, opt-in writes, no silent fallback. Pending environment acceptance and ingress activation.

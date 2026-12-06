# Python-first migration acceptance matrix

Checkpoint: accepted migration SHA 41589498d9108c9db9e6b03cf1831e3dbe6e8f28. PR #49 stays draft. A status of Implemented means source exists, not verified or integrated. The matrix is conservative; a disconnected domain module does not satisfy a vertical feature.

| Workstream | Domain implementation | Database persistence | Private API | Shared contracts | Application bridge | Frontend | Security | Unit tests | Integration tests | Browser tests | Exact-head hosted CI | Migration integration | External release gates |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M01 Organization activity | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Integrated | Externally blocked |
| M02 Scoped usage | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Verified | Integrated | Externally blocked |
| M03 Durable provider health and gateway | Verified | Verified | Verified | Verified | Verified | Not applicable | Verified | Verified | Verified | Verified | Verified | Integrated | Externally blocked |
| M04 Model Hub | Implemented | Implemented | Implemented | Implemented | Implemented | Implemented | Verification pending | Verification pending | Verification pending | Verification pending | Verification pending | Not implemented | Externally blocked |
| M05 Chat and model comparison | Implementing | Not implemented | Not implemented | Implementing | Not implemented | Not implemented | Verification pending | Verification pending | Not implemented | Not implemented | Verification pending | Not implemented | Externally blocked |
| M06 Agent runtime | Implementing | Not implemented | Not implemented | Implementing | Not implemented | Not implemented | Verification pending | Verification pending | Not implemented | Not implemented | Verification pending | Not implemented | Externally blocked |
| M07 Tools and approvals | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Externally blocked |
| M08 Workers and recovery | Implementing | Implementing | Not applicable | Implementing | Not applicable | Not applicable | Verification pending | Verification pending | Verification pending | Not applicable | Verification pending | Not implemented | Externally blocked |
| M09 Knowledge and memory | Implementing | Implemented | Not implemented | Implementing | Not implemented | Not implemented | Verification pending | Verification pending | Verification pending | Not implemented | Verification pending | Not implemented | Externally blocked |
| M10 Multi-agent and workflows | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Externally blocked |
| M11 Final acceptance | Not applicable | Not applicable | Not applicable | Not applicable | Not applicable | Not applicable | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Externally blocked |

## Status notes

- M01/M02/M03: exact-head CI at the accepted gateway passed all four workflows, 714 Python tests, 309 web tests plus 16 dedicated provider HTTP tests, 36 browser tests and 279 pgTAP assertions. M03 frontend is not applicable because health storage and broker recovery are internal; user-facing usage/catalog belong to M02/M04.
- M04: shared fixture, caller JWT Python read path, narrow registry RPC, bridge and UI implemented. Initial run passed 717 Python cases and 293 pgTAP assertions plus actual loopback read/detail authorization; OpenAPI and app typecheck were not yet green. Browser and exact combined acceptance remain pending.
- M05/M06/M09: existing branches preserved; domain or database slices are not end-to-end acceptance. Historical PR #27 does not authorize its unsafe provider bypass.
- M08: a private worker engine has no artificial browser or public application bridge; its internal service RPCs and database integration require actual competing-worker, fencing and restart tests. Domain-facing APIs and browser scenarios are tracked under their respective workstreams.
- M11: implementation-layer columns are not applicable to this cross-cutting acceptance workstream; all integrated features must be verified together.
- External release gates for every row: owner approval for production deployment or final Develop/main merge. M03/M04/M05/M06/M07/M08/M09/M10 additionally require separate approval for any real credential provisioning, live inference, production worker/automation activation or hosted data change; these are not required for offline architecture verification.

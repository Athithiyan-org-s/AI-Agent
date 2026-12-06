# Knowledge worker integration candidate

This candidate extends the existing bounded text and Markdown knowledge schema. The caller authenticates through the private Python API and workspace-scoped RPCs; documents and preferences are private by default. The durable worker obtains a lease-bound context, calculates deterministic local embeddings, and commits the vectors and successful job state in one transaction. No provider transport or hosted database is used by the disposable acceptance check.

The browser supports bounded ingestion, full-text and vector citation search, explicit visibility, memory retention and owner-controlled removal. The new execution path is limited to 32 KiB UTF-8 documents and uses the existing default-off disposable execution guard. It does not enable production ingestion.

Acceptance remains pending: permanent CLI-generated migration, generated contract/type parity, all four exact-head CI gates, and integration of authorized retrieval into Chat and agent contexts. Do not merge this candidate into the migration branch before acceptance.

# NEXORA AI Documentation

This directory contains the product and engineering baseline for NEXORA AI.

## Architecture and technical design

- [System architecture](ARCHITECTURE.md) — system context, module boundaries, data architecture and deployment direction.
- [Technical specifications](TECHNICAL_SPECIFICATIONS.md) — API conventions, endpoint map, auth flow, tenancy, provider abstraction, execution contracts and observability.
- [Architecture diagrams](DIAGRAMS.md) — Mermaid component, sequence, authorization, deployment and state diagrams.
- [Architecture decisions](DECISIONS.md) — recorded technology and architecture decisions.
- [Dependency and tooling baseline](DEPENDENCIES.md) — proposed frontend, backend, AI, infrastructure and testing dependencies.

## Product and delivery

- [Product requirements](PRODUCT_REQUIREMENTS.md) — product vision, user groups, capabilities, principles and success measures.
- [Development roadmap](ROADMAP.md) — phased implementation and exit criteria.
- [Security baseline](SECURITY.md) — trust boundaries, authorization, secrets, data protection and release gates.
- [Environment setup](ENVIRONMENT.md) — isolated local development and Supabase project handling.

## Status and implementation policy

These documents define a proposed architecture and implementation plan. They do not claim application features, security controls, infrastructure or integrations have already been implemented.

The repository is currently at the architecture/specification stage. Review these documents before implementation. Update affected decisions and specifications when design changes. All database changes must be reviewed migrations; all tenant boundaries require automated security tests. Never commit secrets or modify unrelated projects/configurations.

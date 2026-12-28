# AI-Powered Modular Catering ERP — Architecture Blueprint

See full interactive diagram & specification in the repository and architecture documentation.
This document mirrors the system architecture generated for the Catering ERP platform:
1. System Architecture Diagram (Modular Monolith + Event Bus + AI Gateway + Media Service)
2. Module Dependency Diagram (Strict DAG across 29 Registered Modules)
3. Database ER Diagram (PostgreSQL + Prisma + Controlled JSONB + Outbox)
4. Workflow Engine Architecture (Immutable Versions + 13 Safe Node Types + DAG Validation)
5. AI Integration Architecture (Provider-Independent Gateway + Human-in-the-Loop Safety)
6. Project Folder Structure (`packages/contracts`, `apps/api`, `apps/web`)
7. Development Roadmap (Phases 1–7)
8. Security, Testing Strategy & Section 21 Image Management / UI Configuration Studio

## Core Architecture Rules
- Modular monolith with strict module boundaries; no direct cross-module table access.
- Cross-module collaboration happens only through approved service ports or versioned domain events via Transactional Outbox.
- Zero arbitrary code execution in Workflow Engine or Business Rules Engine.
- Financial precision uses PostgreSQL `DECIMAL` columns; JSONB is restricted to validated dynamic config, schemas, custom attributes, and UI layouts.
- Binary images are stored in S3-compatible object storage (never inside PostgreSQL); `MediaAsset` stores metadata and provider references.
- AI operations never bypass RBAC, approvals, database constraints, or audit logging; generated workflows, configs, invoices, and purchase orders enter draft review queues.

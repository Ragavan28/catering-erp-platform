# AI-Powered Modular Catering ERP Platform

A production-oriented **Modular Monolith** Catering & Industrial Mess Management ERP built with React, TypeScript, Vite, Tailwind CSS, React Flow, Recharts, Node.js, Express, PostgreSQL, Prisma, Redis/BullMQ-ready infrastructure, S3-compatible object storage, and a provider-independent AI Intelligence Gateway.

## Architecture Highlights

- **29 Independent Domain Modules** registered dynamically in `ModuleRegistryService` with strict **acyclic DAG validation**, reverse-dependent disable guards, and read-only data preservation.
- **Zero Arbitrary Code Execution:** Both the **Workflow Execution Engine** (13 node types, immutable published versions, running-instance pinning, rollback) and **Business Rules Engine** (nested `AND`/`OR`, comparison, date, and `valueRef` operators) run strictly on validated ASTs and whitelisted action handlers.
- **Versioned Configuration Engine & Dynamic Form Builder:** Draft → Validate → Publish → Snapshot → Immutable Rollback, plus 14 dynamic field types with hybrid persistence (strongly typed relational tables + validated `JSONB` custom attributes).
- **Event-Driven Integration:** Central Event Bus with Transactional Outbox schema (`DomainEvent` / `EventDelivery`), idempotency keys, retry policies, and Dead Letter Queue.
- **Provider-Independent AI Gateway:** Supports `MOCK` (zero external API keys), `OPENAI`, `GEMINI`, and `ANTHROPIC` adapters with RBAC-checked tool calls, draft-only proposals, NL → Workflow drafts, invoice extraction review, meal forecasting, and full `AIExecutionLog` auditing.
- **Central Image Management & UI Configuration Studio:** Binary images are stored outside PostgreSQL via swappable `StorageProviderPort` adapters (`LOCAL`, `S3`, `MINIO`, `CLOUDFLARE_R2`, `SUPABASE_STORAGE`), with category SVG fallbacks and customizable dashboard widgets.

## Workspace Layout

```text
packages/contracts/   # Shared API-first Zod contracts, event envelopes, AST & DAG schemas
apps/api/             # Modular monolith Express API, core engines, Prisma schema, 29 modules, Vitest suites
apps/web/             # Modern white + navy SaaS frontend, React Flow Workflow Designer, Menu Planner & Studios
docs/architecture.md  # System architecture documentation
docker-compose.yml    # PostgreSQL 16, Redis 7, MinIO (S3), API & Web
```

## Quick Start (Local)

```powershell
# 1. Install workspace dependencies
npm install

# 2. Configure environment
Copy-Item .env.example .env

# 3. Copy generated food photography assets (see list in setup output)
New-Item -ItemType Directory -Force apps\web\public\images

# 4. Build shared contracts, generate Prisma client, typecheck & run tests
npm run build -w @catering-erp/contracts
npm run db:generate
npm run typecheck
npm run test

# 5. Start API (http://localhost:4000) and Web (http://localhost:5173)
npm run dev:api
npm run dev:web
```

## Docker Compose Stack (PostgreSQL + Redis + MinIO S3 + API + Web)

```powershell
docker compose up --build
```

## OpenAPI 3.1 Contract

- Live endpoint: `GET http://localhost:4000/api/v1/openapi.json`
- Static snapshot export: `npm run openapi:export`

## Security Notes

- In development, `ALLOW_DEMO_AUTH=true` provisions a demo owner actor when no `Authorization: Bearer` header is sent. Set `NODE_ENV=production`, `ALLOW_DEMO_AUTH=false`, and a strong `JWT_SECRET` in production.
- AI-generated workflows, configs, purchase drafts, extracted invoices, and images always require human review/approval before publishing or posting.

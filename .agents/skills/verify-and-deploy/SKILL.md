---
name: verify-and-deploy
description: >-
  Runs end-to-end verification, builds, tests, Prisma client/schema sync, Docker
  Compose rebuilds, and health smoke checks for the Annapoorna Catering ERP
  monorepo. Use this skill after code changes, before finalizing features, or
  when the user asks to verify, test, build, or deploy via Docker.
---

# Verify & Deploy Runbook (Catering ERP)

Follow this procedure after modifying code in `packages/contracts`, `apps/api`, or `apps/web`.

## Quick Option: One-Click Verification Script

Run the workspace script [verify.ps1](../../../scripts/verify.ps1) from the repo root in PowerShell:

| Goal | Command |
|---|---|
| Standard check (contracts + typecheck + test + build) | `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1` |
| Fast check (skip API/Web production build) | `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipBuild` |
| After `schema.prisma` edits (local) | `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -WithPrisma` |
| Rebuild & verify Docker stack | `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -WithDocker` |
| Docker rebuild + push Prisma schema changes | `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1 -WithDocker -PushDb` |

## Manual Verification Steps

1. **Contracts Build** *(required whenever `packages/contracts/` changes)*:
   `npm run build:contracts`
2. **Prisma Client Generation** *(required whenever `apps/api/prisma/schema.prisma` changes)*:
   `npm run db:generate`
3. **Typecheck (all workspaces)**:
   `npm run typecheck`
4. **API Tests (Vitest)**:
   `npm run test`
5. **Production Build (contracts, API, Web)**:
   `npm run build`

## Docker Rebuild & Smoke Check

1. Rebuild and start containers:
   `docker compose up -d --build`
2. Apply schema updates *(only when `schema.prisma` changed)*:
   `docker compose exec api npx prisma db push`
3. Check running status:
   `docker compose ps`
4. Smoke check endpoints:
   - API liveness: `http://localhost:4000/healthz` (expect `{"ok": true, "service": "catering-erp-api"}`)
   - OpenAPI 3.1 spec: `http://localhost:4000/api/v1/openapi.json`
   - Web UI: `http://localhost:8080`

## Reporting Checklist

- Report every step executed with exact PASS/FAIL status.
- If a step fails, fix all reported errors together and re-run from the affected step.
- If the shell/sandbox blocks execution, explicitly state which commands could not be run and ask the user to run `scripts/verify.ps1` locally.

## Common Troubleshooting

- **Missing exports from `@catering-erp/contracts`**: On Windows zero-symlink setups, `npm install` copies `packages/contracts` into `apps/*/node_modules/@catering-erp/contracts`. Re-run `scripts/verify.ps1` (which auto-syncs `dist/`) or re-run `npm install --prefix apps/api` and `npm install --prefix apps/web` after `npm run build:contracts`.
- **Prisma client type errors**: Run `npm run db:generate` after editing `apps/api/prisma/schema.prisma`.
- **API exits on boot with module DAG error**: Check `dependencies` in `apps/api/src/modules/catalog.ts` for missing module IDs or cycles.
- **Stale browser demo state**: Open Settings in the UI and click **Reset Demo Data** when seed data structures change.

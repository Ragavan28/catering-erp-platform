# Annapoorna Catering ERP — Agent Rules

## Architecture Essentials
- **Modular Monolith**: `packages/contracts` (shared Zod schemas & events), `apps/api` (Express + Prisma + PostgreSQL + Redis + MinIO/S3), `apps/web` (React + Vite + Tailwind + React Flow + Recharts).
- **Strict Acyclic Module DAG**: Every module registered in `apps/api/src/modules/catalog.ts` (and mirrored in `apps/web/src/data/erp-context.tsx`) must have valid, cycle-free dependencies.
- **Zero Arbitrary Code Execution**: Rules and Workflow engines run strictly on validated ASTs and whitelisted action handlers.
- **Contracts First**: Build `packages/contracts` (`npm run build:contracts`) before typechecking or building `apps/api` or `apps/web` whenever anything in `packages/contracts/` changes.
- **Data & Precision**: Use PostgreSQL `DECIMAL` for financial columns; never store binary images in PostgreSQL (use `MediaAsset` + `StorageProviderPort`).

## Post-Change Verification Rule
After making code changes (skip for pure Q&A or read-only requests):
1. Follow the runbook in `.agents/skills/verify-and-deploy/SKILL.md`.
2. Run local verification via `powershell -ExecutionPolicy Bypass -File scripts/verify.ps1`:
   - Pass `-WithPrisma` if `apps/api/prisma/schema.prisma` changed.
   - Pass `-WithDocker` (and `-PushDb` if `schema.prisma` changed) when Docker rebuild/deployment verification is requested.
3. If `run_command` is unavailable or blocked in the current environment, **never claim checks passed** — explicitly report which steps were not executed and provide the exact command for the user to run.

## Docker Build Notes
- `apps/api/Dockerfile` already runs `npm run build --prefix packages/contracts`, `npm run db:generate --prefix apps/api`, and `npm run build --prefix apps/api`.
- `apps/web/Dockerfile` already runs `npm run build --prefix packages/contracts` and `npm run build --prefix apps/web` (`tsc --noEmit && vite build`).
- Docker startup does **not** automatically push/migrate Prisma schema changes — run `docker compose exec api npx prisma db push` (or `npm run db:migrate` locally) whenever `schema.prisma` changes.

## Shell Compatibility (Windows PowerShell 5.1)
- Avoid `&&` / `||` chaining and POSIX-only tools; check `$LASTEXITCODE` between commands.

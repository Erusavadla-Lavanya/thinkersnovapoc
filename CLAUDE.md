# CLAUDE.md – working rules for AI coding sessions

Multi-tenant HRMS: NestJS + Prisma back end (`backend/`), React Module Federation front end (`frontend/`), AWS deploy (`deploy/`). The structure map and setup are in `README.md`.

## Before any change: load the context

1. Read `context/README.md` (index and read order).
2. Read the module docs for the area you touch: `context/modules/<module>.md`.
3. Always follow:
   - `context/coding-standards.md`: patterns, file size limits (pages ≤ 250 lines, components and hooks ≤ 200, services ≤ 400)
   - `context/security-guidelines.md`: secrets, tenant isolation, validation
   - `context/authorization-and-tenancy.md` for any back-end or database change
4. Check `context/known-issues.md` before fixing a bug; it may already be listed.

`context/` is the source of truth. If the code and a doc disagree, trust the code, then fix the doc in the same change.

## Hard rules

- **Never read, print or send the contents of `.env` files.** Use `.env.example` for setting names.
- Never accept `tenantId` from clients; tenant-scoped rows are created with `tenantId: ''` (filled in by the Prisma extension).
- Every new endpoint uses a DTO with class-validator decorators.
- No new libraries, frameworks or state managers without the owner's approval.
- Destructive operations (deleting data, applying migrations to shared databases, deploys, Cognito or AWS changes) need explicit approval.
- Report checks honestly: a check that did not run is NOT RUN, never "passed".

## Checks (run the ones for the area you changed)

| Area | Commands (working directory) |
|---|---|
| Back end | `npx tsc --noEmit`, `npm run lint`, `npm test`, `npx nest build` (backend) |
| Database | `npx prisma validate` (backend) |
| Front end | `npm run typecheck`, `npm run build` (frontend) |
| Context docs and agent | `npm test` (ai-agent): fails when a context doc points to a file that no longer exists |

## After a change

- Update the affected `context/` docs (and the "Last verified" date and "Sources" line) in the same commit.
- Small commits with a clear message; end AI-assisted commits with a `Co-Authored-By:` line.
- Larger work: plan first (`docs/development-process.md`); architectural decisions go in `context/decisions/`.

## Tools in this repository

- **GLOBAL AGENT** (`ai-agent/`): `npm run agent -- analyze | context:check | review <module> | explain "<q>" | plan feature "<text>" | feature "<text>" | bug "<text>"`. It uses the model in `ai-agent/.env` (local Ollama by default). Reports go to `context/reports/`.
- Human docs: `docs/README.md`.

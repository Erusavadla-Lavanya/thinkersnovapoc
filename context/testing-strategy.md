# Testing strategy

> Last verified: 2026-12-14
> Sources: backend/package.json, frontend/package.json, backend/src/ai/ai.service.spec.ts, backend/src/rag/rag.service.spec.ts, backend/src/aidlc/aidlc.service.spec.ts, backend/src/auth/permissions.guard.spec.ts

## What exists

| Area | Framework | Tests |
|---|---|---|
| Backend | Jest + ts-jest (`rootDir: src`, files `*.spec.ts` next to source) | 4 suites, 14 tests: `ai.service.spec.ts`, `rag.service.spec.ts`, `aidlc.service.spec.ts`, `permissions.guard.spec.ts` |
| Frontend | none | none |
| End-to-end / integration | none | none |

Last run 2026-12-14: **4 suites passed, 14 tests passed**.

## Valid validation commands

| Check | Command (working directory) |
|---|---|
| Backend type check | `npx tsc --noEmit` (backend) |
| Backend tests | `npm test` (backend) |
| Backend build | `npx nest build` (backend) |
| Prisma schema | `npx prisma validate`, `npx prisma format` (backend) |
| Frontend type check | `npm run typecheck` (frontend) |
| Frontend build | `npm run build` (frontend) |

**Do not use `npm run lint`** as a check: there is no ESLint config, and the script runs `eslint --fix`, which rewrites files.

## Rules

- A check that did not run is reported as NOT RUN, never as passed.
- An area without tests is reported as "no tests exist".
- New backend logic gets a `*.spec.ts` next to the changed file, using `@nestjs/testing` or plain class instances with mocked `PrismaService` (see `permissions.guard.spec.ts`).
- Adding a frontend test framework is a new dependency and needs approval.

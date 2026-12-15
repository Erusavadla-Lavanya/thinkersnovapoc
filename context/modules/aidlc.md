# Module: aidlc

> Last verified: 2026-12-15
> Sources: backend/src/aidlc/aidlc.controller.ts, backend/src/aidlc/aidlc-orchestrator.service.ts, backend/src/aidlc/aidlc.repository.ts, backend/src/aidlc/aidlc.types.ts, frontend/packages/host/src/pages/ai/AidlcDashboardPage.tsx

**Keywords:** aidlc, workflow, agents, plan generation, approval

## What it does
A super-admin-only pipeline that runs 10 roles in sequence through `AiService.generateChatCompletion` and stores each role's **text output** in `AidlcWorkflow.steps`. It never edits files or runs commands. Status: `running` → `awaiting_approval` (or `failed`) → `approved`.

## Roles
requirement_analysis, architecture, database, frontend_dev, backend_dev, qa, security, code_review, devops, documentation.

## Files
Backend `backend/src/aidlc/` (+ `aidlc.service.spec.ts`). Frontend `host/src/pages/ai/AidlcDashboardPage.tsx`, **commented out** in `App.tsx` and `AppSidebar.tsx`. The owner does not use AIDLC in this project (2026-12-15); leave it hidden.

## Relation to GLOBAL AGENT
GLOBAL AGENT reuses these role names as phase vocabulary but is a separate developer tool that edits files. See decisions/architecture-decisions.md ADR-002.

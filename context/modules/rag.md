# Module: rag

> Last verified: 2026-12-15
> Sources: backend/src/rag/rag.controller.ts, backend/src/rag/rag.repository.ts, backend/src/rag/rag.types.ts, backend/src/rag/chunking/chunking.service.ts, backend/src/rag/vector-store/vector-store.service.ts, backend/src/rag/query-engine/query-engine.service.ts, backend/src/rag/document-management/document-management.service.ts, frontend/packages/host/src/pages/ai/RagAssistantPage.tsx

**Keywords:** rag, ai assistant, knowledge base, document, policy, question, answer, embedding, chunk, archive, reindex

## Backend files
`backend/src/rag/`: `rag.controller.ts`, `rag.repository.ts` (`PrismaRagRepository`, `TenantScope`), `rag.types.ts` (categories, statuses), `text-extraction/`, `chunking/` (600 chars, 100 overlap), `vector-store/` (cosine search, top 4, min score 0.15, role filter), `query-engine/` (prompt + citations), `document-management/` (create/index, list, reindex, archive, delete). Test: `rag.service.spec.ts`. `POST /rag/query` is rate limited to 20 requests per minute per client. The page shows errors and success messages for upload, re-index and delete.

## Frontend files
`host/src/pages/ai/RagAssistantPage.tsx`.

## Data
`KnowledgeDocument`, `DocumentChunk` (manual tenant scope: tenant rows; super_admin sees all; null tenant = platform-wide).

## Categories
hr_policy, leave_policy, attendance_policy, payroll_guideline, handbook, onboarding, benefits, compliance, training, platform_docs.

## Statuses
pending, processing, indexed, failed, archived.

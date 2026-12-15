# Verification: the AI assistant answers from the vector store, not from source files

> Covers review item 23 (a core behaviour was never verified).
> **Date:** 15 Dec 2026 · **Result: PASSED**

## What was tested

That the AI HR assistant answers from document chunks and embeddings stored in PostgreSQL, not from files on disk, and that it stays inside the asking company's data.

## Setup

| Item | Value |
|---|---|
| Company (tenant) | wipro: one indexed document, "Employee Leave and Attendance Policy", stored as **5 chunks** with embeddings |
| Chat model / embeddings | Ollama `llama3.2:3b` / `nomic-embed-text` (768 dimensions) |
| Code path | `QueryEngineService.query(question, tenantId, role)`, the same service `POST /api/rag/query` calls |
| Source file | `sample-documents/employee-leave-and-attendance-policy.txt` |

## Steps

1. Moved the source file **out of the project** (the `sample-documents/` folder was empty).
2. Asked three questions as an employee of wipro through the real back-end services.
3. Asked the same policy question as an employee of another company (abc).
4. Put the source file back.

The code was also checked: nothing under `backend/src/rag/` reads files at query time (no `fs` usage). Uploaded documents are stored as text in `KnowledgeDocument` and `DocumentChunk` rows.

## Results

| # | Question (company) | Answer | Sources (similarity) | Time |
|---|---|---|---|---|
| 1 | How many casual leave days do employees get per year? (wipro) | "…employees are entitled to 12 days of casual leave per year." ✅ | Policy, 4 chunks (0.82, 0.77, 0.76, 0.69) | 13.0 s |
| 2 | When is salary paid? (wipro) | "…salaries are processed on the last working day of each month." ✅ | Policy, 4 chunks (0.57, 0.56, 0.52, 0.50) | 6.3 s |
| 3 | What is the capital of France? (wipro) | Refused: not covered by company policy sources ✅ | Low similarity (≈0.33) | 4.1 s |
| 4 | How many casual leave days…? (abc) | "I could not find any authorized company policy or knowledge base document covering that question." ✅ | None: abc has no documents, and wipro's are not visible to it | 0.07 s |

## Conclusion

- Answers come from the **vector store in PostgreSQL**; the source file is not needed after indexing.
- Answers cite their sources and stay within the documents (off-topic question refused).
- **Tenant isolation holds:** another company cannot get answers from wipro's document.

## How to repeat it

1. Index a document as a company admin (AI HR Assistant → Upload & Index).
2. Delete or move the original file.
3. Ask a question covered by the document as an employee of that company: it answers with sources.
4. Ask the same question as an employee of another company: no answer, no sources.

## Known limits

Similarity search runs in Node over all of the company's chunks (KI-005 in `context/known-issues.md`). That is fine for tens of documents; move to pgvector before large knowledge bases. Ollama on a laptop takes 4–13 s per answer; a hosted model is faster.

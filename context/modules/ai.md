# Module: ai

> Last verified: 2026-12-14
> Sources: backend/src/ai/ai.service.ts, backend/src/ai/ai.module.ts, backend/src/ai/ai.service.spec.ts

**Keywords:** ai, llm, model, openai, embedding, chat completion, fallback

## What it does
`AiService`: OpenAI-compatible client. `generateEmbedding(text)` → `POST {AI_BASE_URL}/embeddings`; `generateChatCompletion(messages)` → `POST {AI_BASE_URL}/chat/completions`. Defaults: base `https://api.openai.com/v1`, chat model `gpt-4o-mini`, embedding model `text-embedding-3-small`.

Without `AI_API_KEY`: deterministic local embedding and a chat reply whose `model` is `local-fallback`. This fallback is for demos only and must never be treated as generated code.

## Used by
RAG (embeddings, answers), AIDLC (role outputs). Test: `ai.service.spec.ts`.

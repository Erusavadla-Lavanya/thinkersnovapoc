import { Injectable } from '@nestjs/common';
import { AiService } from '../../ai/ai.service';
import { DocumentManagementService } from '../document-management/document-management.service';
import { RagCitation, RagQueryResult } from '../rag.types';
import { VectorStoreService } from '../vector-store/vector-store.service';

@Injectable()
export class QueryEngineService {
  constructor(
    private readonly ai: AiService,
    private readonly vectorStore: VectorStoreService,
    private readonly documentManagement: DocumentManagementService,
  ) {}

  async query(
    rawQuestion: string,
    tenantId: string | null,
    userRole: string,
  ): Promise<RagQueryResult> {
    const sanitizedQuestion = this.ai.sanitizePromptInput(rawQuestion);
    const queryEmbedding = await this.ai.generateEmbedding(sanitizedQuestion);
    const matches = await this.vectorStore.search(queryEmbedding, tenantId, userRole, 4, 0.15);

    if (matches.length === 0) {
      return {
        answer:
          'I could not find any authorized company policy or knowledge base document covering that question.',
        citations: [],
        grounded: false,
      };
    }

    const citations: RagCitation[] = await Promise.all(matches.map(async ({ chunk, score }) => {
      let title = 'Company Policy';
      try {
        title = (await this.documentManagement.getById(chunk.documentId, tenantId)).title;
      } catch {
        // fallback title
      }
      return {
        documentId: chunk.documentId,
        title,
        category: chunk.category,
        version: chunk.version,
        score: Number(score.toFixed(3)),
        excerpt: chunk.content.slice(0, 180),
      };
    }));

    const contextBlock = matches
      .map((m, idx) => `[Source ${idx + 1}]: ${this.ai.sanitizePromptInput(m.chunk.content)}`)
      .join('\n\n');

    const completion = await this.ai.generateChatCompletion([
      {
        role: 'system',
        content:
          'You are an enterprise HRMS assistant. Answer strictly using the provided company policy sources. If the answer is not in the sources, state that clearly.',
      },
      {
        role: 'user',
        content: `Sources:\n${contextBlock}\n\nQuestion: ${sanitizedQuestion}`,
      },
    ]);

    return {
      answer: completion.content,
      citations,
      grounded: true,
    };
  }
}


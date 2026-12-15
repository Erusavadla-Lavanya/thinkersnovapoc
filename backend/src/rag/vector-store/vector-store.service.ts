import { Inject, Injectable } from '@nestjs/common';
import { DocumentChunk } from '../rag.types';
import { RAG_REPOSITORY, RagRepository } from '../rag.repository';

export interface ScoredChunk {
  chunk: DocumentChunk;
  score: number;
}

@Injectable()
export class VectorStoreService {
  constructor(@Inject(RAG_REPOSITORY) private readonly repo: RagRepository) {}

  async upsertChunks(documentId: string, documentChunks: DocumentChunk[]): Promise<void> {
    await this.repo.replaceChunks(documentId, documentChunks);
  }

  async deleteByDocumentId(documentId: string): Promise<void> {
    await this.repo.deleteChunks(documentId);
  }

  /**
   * Performs tenant-isolated and role-filtered cosine similarity search.
   */
  async search(
    queryEmbedding: number[],
    tenantId: string | null,
    userRole: string,
    topK = 4,
    minScore = 0.15,
  ): Promise<ScoredChunk[]> {
    const results: ScoredChunk[] = [];
    // Strict tenant isolation: a tenant sees only its own chunks; with no tenant,
    // super_admin sees everything and others only platform-wide (null) chunks.
    const candidates = await this.repo.findChunks({
      tenantId,
      includeAllTenants: tenantId === null && userRole === 'super_admin',
    });

    for (const chunk of candidates) {
      if (!chunk.allowedRoles.includes(userRole) && userRole !== 'super_admin') {
        continue;
      }

      const score = this.cosineSimilarity(queryEmbedding, chunk.embedding);
      if (score >= minScore) {
        results.push({ chunk, score });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, topK);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length || a.length === 0) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dot / denom;
  }
}


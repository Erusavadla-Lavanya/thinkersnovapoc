import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { AiService } from '../../ai/ai.service';
import { ChunkingService } from '../chunking/chunking.service';
import { DocumentCategory, DocumentChunk, KnowledgeDocument } from '../rag.types';
import { TextExtractionService } from '../text-extraction/text-extraction.service';
import { VectorStoreService } from '../vector-store/vector-store.service';
import { RAG_REPOSITORY, RagRepository } from '../rag.repository';

export interface CreateDocumentInput {
  tenantId: string | null;
  title: string;
  category: DocumentCategory;
  content: string;
  allowedRoles?: string[];
  uploadedBy: string;
}

@Injectable()
export class DocumentManagementService {
  constructor(
    @Inject(RAG_REPOSITORY) private readonly repo: RagRepository,
    private readonly textExtraction: TextExtractionService,
    private readonly chunking: ChunkingService,
    private readonly ai: AiService,
    private readonly vectorStore: VectorStoreService,
  ) {}

  async createAndIndex(input: CreateDocumentInput): Promise<KnowledgeDocument> {
    const now = new Date().toISOString();
    const doc: KnowledgeDocument = {
      id: randomUUID(),
      tenantId: input.tenantId,
      title: input.title.trim(),
      category: input.category,
      content: input.content,
      version: 1,
      status: 'processing',
      allowedRoles: input.allowedRoles?.length ? input.allowedRoles : ['super_admin', 'tenant_admin', 'employee'],
      uploadedBy: input.uploadedBy,
      createdAt: now,
      updatedAt: now,
    };

    await this.repo.saveDocument(doc);
    await this.indexDocument(doc);
    return doc;
  }

  async listByTenant(tenantId: string | null, userRole: string): Promise<KnowledgeDocument[]> {
    const docs = await this.repo.listDocuments({
      tenantId,
      includeAllTenants: tenantId === null && userRole === 'super_admin',
    });
    return docs.filter(
      (doc) => doc.status !== 'archived' && (userRole === 'super_admin' || doc.allowedRoles.includes(userRole)),
    );
  }

  async getById(id: string, tenantId: string | null): Promise<KnowledgeDocument> {
    const doc = await this.repo.getDocument(id);
    if (!doc || (tenantId !== null && doc.tenantId !== tenantId)) {
      throw new NotFoundException('Knowledge document not found');
    }
    return doc;
  }

  async reindex(id: string, tenantId: string | null): Promise<KnowledgeDocument> {
    const doc = await this.getById(id, tenantId);
    doc.version += 1;
    doc.status = 'processing';
    doc.errorMessage = undefined;
    doc.updatedAt = new Date().toISOString();
    await this.repo.saveDocument(doc);
    await this.indexDocument(doc);
    return doc;
  }

  async archive(id: string, tenantId: string | null): Promise<KnowledgeDocument> {
    const doc = await this.getById(id, tenantId);
    doc.status = 'archived';
    doc.updatedAt = new Date().toISOString();
    await this.vectorStore.deleteByDocumentId(doc.id);
    await this.repo.saveDocument(doc);
    return doc;
  }

  async delete(id: string, tenantId: string | null): Promise<void> {
    const doc = await this.getById(id, tenantId);
    await this.repo.deleteDocument(doc.id);
  }

  private async indexDocument(doc: KnowledgeDocument): Promise<void> {
    try {
      const normalized = this.textExtraction.extractAndNormalize(doc.content);
      const rawChunks = this.chunking.chunkText(normalized);
      const docChunks: DocumentChunk[] = [];

      for (let i = 0; i < rawChunks.length; i++) {
        const embedding = await this.ai.generateEmbedding(rawChunks[i]);
        docChunks.push({
          id: `${doc.id}_v${doc.version}_${i}`,
          documentId: doc.id,
          tenantId: doc.tenantId,
          category: doc.category,
          version: doc.version,
          allowedRoles: doc.allowedRoles,
          chunkIndex: i,
          content: rawChunks[i],
          embedding,
        });
      }

      await this.vectorStore.upsertChunks(doc.id, docChunks);
      doc.status = 'indexed';
    } catch (err: any) {
      doc.status = 'failed';
      doc.errorMessage = err?.message || 'Indexing failed';
    }
    doc.updatedAt = new Date().toISOString();
    await this.repo.saveDocument(doc);
  }
}

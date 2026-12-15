import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DocumentCategory, DocumentChunk, DocumentStatus, KnowledgeDocument } from './rag.types';

export const RAG_REPOSITORY = Symbol('RAG_REPOSITORY');

/**
 * Which chunks/documents a caller may see.
 * - tenantId set: only that tenant's records
 * - tenantId null + includeAllTenants: everything (super_admin)
 * - tenantId null otherwise: only platform-wide (tenantId null) records
 */
export interface TenantScope {
  tenantId: string | null;
  includeAllTenants: boolean;
}

export interface RagRepository {
  saveDocument(doc: KnowledgeDocument): Promise<void>;
  getDocument(id: string): Promise<KnowledgeDocument | null>;
  listDocuments(scope: TenantScope): Promise<KnowledgeDocument[]>;
  deleteDocument(id: string): Promise<void>;
  replaceChunks(documentId: string, chunks: DocumentChunk[]): Promise<void>;
  deleteChunks(documentId: string): Promise<void>;
  findChunks(scope: TenantScope): Promise<DocumentChunk[]>;
}

function inScope(recordTenantId: string | null, scope: TenantScope): boolean {
  if (scope.tenantId !== null) return recordTenantId === scope.tenantId;
  return scope.includeAllTenants || recordTenantId === null;
}

/** In-memory store: used by unit tests and as a no-database fallback. */
export class InMemoryRagRepository implements RagRepository {
  private readonly documents = new Map<string, KnowledgeDocument>();
  private readonly chunks = new Map<string, DocumentChunk>();

  async saveDocument(doc: KnowledgeDocument) {
    this.documents.set(doc.id, { ...doc, allowedRoles: [...doc.allowedRoles] });
  }

  async getDocument(id: string) {
    const doc = this.documents.get(id);
    return doc ? { ...doc, allowedRoles: [...doc.allowedRoles] } : null;
  }

  async listDocuments(scope: TenantScope) {
    return Array.from(this.documents.values())
      .filter((d) => inScope(d.tenantId, scope))
      .map((d) => ({ ...d, allowedRoles: [...d.allowedRoles] }));
  }

  async deleteDocument(id: string) {
    await this.deleteChunks(id);
    this.documents.delete(id);
  }

  async replaceChunks(documentId: string, chunks: DocumentChunk[]) {
    await this.deleteChunks(documentId);
    for (const chunk of chunks) this.chunks.set(chunk.id, chunk);
  }

  async deleteChunks(documentId: string) {
    for (const [id, chunk] of this.chunks.entries()) {
      if (chunk.documentId === documentId) this.chunks.delete(id);
    }
  }

  async findChunks(scope: TenantScope) {
    return Array.from(this.chunks.values()).filter((c) => inScope(c.tenantId, scope));
  }
}

/** PostgreSQL-backed store: documents and embeddings survive restarts and are shared across instances. */
@Injectable()
export class PrismaRagRepository implements RagRepository {
  constructor(private readonly prisma: PrismaService) {}

  private where(scope: TenantScope) {
    if (scope.tenantId !== null) return { tenantId: scope.tenantId };
    return scope.includeAllTenants ? {} : { tenantId: null };
  }

  private toDocument(row: any): KnowledgeDocument {
    return {
      id: row.id,
      tenantId: row.tenantId,
      title: row.title,
      category: row.category as DocumentCategory,
      content: row.content,
      version: row.version,
      status: row.status as DocumentStatus,
      allowedRoles: row.allowedRoles,
      uploadedBy: row.uploadedBy,
      errorMessage: row.errorMessage ?? undefined,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async saveDocument(doc: KnowledgeDocument) {
    const data = {
      tenantId: doc.tenantId,
      title: doc.title,
      category: doc.category,
      content: doc.content,
      version: doc.version,
      status: doc.status,
      allowedRoles: doc.allowedRoles,
      uploadedBy: doc.uploadedBy,
      errorMessage: doc.errorMessage ?? null,
    };
    await this.prisma.knowledgeDocument.upsert({
      where: { id: doc.id },
      create: { id: doc.id, ...data },
      update: data,
    });
  }

  async getDocument(id: string) {
    const row = await this.prisma.knowledgeDocument.findUnique({ where: { id } });
    return row ? this.toDocument(row) : null;
  }

  async listDocuments(scope: TenantScope) {
    const rows = await this.prisma.knowledgeDocument.findMany({
      where: this.where(scope),
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => this.toDocument(r));
  }

  async deleteDocument(id: string) {
    await this.prisma.knowledgeDocument.delete({ where: { id } }); // chunks cascade
  }

  async replaceChunks(documentId: string, chunks: DocumentChunk[]) {
    await this.prisma.$transaction([
      this.prisma.documentChunk.deleteMany({ where: { documentId } }),
      this.prisma.documentChunk.createMany({
        data: chunks.map((c) => ({
          id: c.id,
          documentId: c.documentId,
          tenantId: c.tenantId,
          category: c.category,
          version: c.version,
          allowedRoles: c.allowedRoles,
          chunkIndex: c.chunkIndex,
          content: c.content,
          embedding: c.embedding,
        })),
      }),
    ]);
  }

  async deleteChunks(documentId: string) {
    await this.prisma.documentChunk.deleteMany({ where: { documentId } });
  }

  async findChunks(scope: TenantScope) {
    const rows = await this.prisma.documentChunk.findMany({ where: this.where(scope) });
    return rows.map((r) => ({
      id: r.id,
      documentId: r.documentId,
      tenantId: r.tenantId,
      category: r.category as DocumentCategory,
      version: r.version,
      allowedRoles: r.allowedRoles,
      chunkIndex: r.chunkIndex,
      content: r.content,
      embedding: r.embedding,
    }));
  }
}

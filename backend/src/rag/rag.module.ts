import { Module } from '@nestjs/common';
import { ChunkingService } from './chunking/chunking.service';
import { DocumentManagementService } from './document-management/document-management.service';
import { QueryEngineService } from './query-engine/query-engine.service';
import { RagController } from './rag.controller';
import { TextExtractionService } from './text-extraction/text-extraction.service';
import { VectorStoreService } from './vector-store/vector-store.service';
import { PrismaRagRepository, RAG_REPOSITORY } from './rag.repository';

@Module({
  controllers: [RagController],
  providers: [
    { provide: RAG_REPOSITORY, useClass: PrismaRagRepository },
    TextExtractionService,
    ChunkingService,
    VectorStoreService,
    DocumentManagementService,
    QueryEngineService,
  ],
  exports: [DocumentManagementService, QueryEngineService],
})
export class RagModule {}


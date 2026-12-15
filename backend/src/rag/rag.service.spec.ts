import { ConfigService } from '@nestjs/config';
import { AiService } from '../ai/ai.service';
import { ChunkingService } from './chunking/chunking.service';
import { DocumentManagementService } from './document-management/document-management.service';
import { QueryEngineService } from './query-engine/query-engine.service';
import { TextExtractionService } from './text-extraction/text-extraction.service';
import { VectorStoreService } from './vector-store/vector-store.service';
import { InMemoryRagRepository } from './rag.repository';

describe('RAG Pipeline', () => {
  const mockConfig = { get: jest.fn(() => '') } as unknown as ConfigService;
  let ai: AiService;
  let vectorStore: VectorStoreService;
  let docMgmt: DocumentManagementService;
  let queryEngine: QueryEngineService;

  beforeEach(() => {
    ai = new AiService(mockConfig);
    const repo = new InMemoryRagRepository();
    vectorStore = new VectorStoreService(repo);
    docMgmt = new DocumentManagementService(
      repo,
      new TextExtractionService(),
      new ChunkingService(),
      ai,
      vectorStore,
    );
    queryEngine = new QueryEngineService(ai, vectorStore, docMgmt);
  });

  it('indexes a tenant document and retrieves grounded citations', async () => {
    const doc = await docMgmt.createAndIndex({
      tenantId: 'tenant-acme',
      title: 'Acme Leave Policy',
      category: 'leave_policy',
      content: 'Full-time employees receive 18 days of paid annual leave per year.',
      uploadedBy: 'admin@acme.com',
    });

    expect(doc.status).toBe('indexed');
    const result = await queryEngine.query('How many days of annual leave?', 'tenant-acme', 'employee');
    expect(result.grounded).toBe(true);
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0].title).toBe('Acme Leave Policy');
  });

  it('enforces strict tenant isolation', async () => {
    await docMgmt.createAndIndex({
      tenantId: 'tenant-acme',
      title: 'Acme Secret Policy',
      category: 'hr_policy',
      content: 'Acme bonus structure is 15% of base salary.',
      uploadedBy: 'admin@acme.com',
    });

    const otherTenantResult = await queryEngine.query('What is the bonus structure?', 'tenant-wayne', 'employee');
    expect(otherTenantResult.grounded).toBe(false);
    expect(otherTenantResult.citations).toHaveLength(0);
  });

  it('enforces role-based document permissions', async () => {
    await docMgmt.createAndIndex({
      tenantId: 'tenant-acme',
      title: 'HR Admin Only Guidelines',
      category: 'payroll_guideline',
      content: 'Executive compensation bands are confidential.',
      allowedRoles: ['tenant_admin'],
      uploadedBy: 'admin@acme.com',
    });

    const empResult = await queryEngine.query('Executive compensation', 'tenant-acme', 'employee');
    expect(empResult.grounded).toBe(false);
  });
});


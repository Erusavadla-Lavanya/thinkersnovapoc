export type DocumentCategory =
  | 'hr_policy'
  | 'leave_policy'
  | 'attendance_policy'
  | 'payroll_guideline'
  | 'handbook'
  | 'onboarding'
  | 'benefits'
  | 'compliance'
  | 'training'
  | 'platform_docs';

export type DocumentStatus = 'pending' | 'processing' | 'indexed' | 'failed' | 'archived';

export interface KnowledgeDocument {
  id: string;
  tenantId: string | null; // null = platform-wide (super_admin)
  title: string;
  category: DocumentCategory;
  content: string;
  version: number;
  status: DocumentStatus;
  allowedRoles: string[]; // e.g. ['super_admin', 'tenant_admin', 'employee']
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  errorMessage?: string;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  tenantId: string | null;
  category: DocumentCategory;
  version: number;
  allowedRoles: string[];
  chunkIndex: number;
  content: string;
  embedding: number[];
}

export interface RagCitation {
  documentId: string;
  title: string;
  category: DocumentCategory;
  version: number;
  score: number;
  excerpt: string;
}

export interface RagQueryResult {
  answer: string;
  citations: RagCitation[];
  grounded: boolean;
}


import { useEffect, useState } from 'react';
import { ownRequest } from '../../../utils/api';

export interface CompanyDocument {
  id: string;
  title: string;
  category: string;
  content: string;
  allowedRoles: string[];
  createdAt: string;
}

export const categoryLabel = (category: string) => category.replace(/_/g, ' ').replace(/^hr\b/, 'HR').replace(/^./, (c) => c.toUpperCase());

export const isNew = (doc: CompanyDocument) => Date.now() - new Date(doc.createdAt).getTime() < 7 * 86_400_000;

/** Documents the company shared with employees (uploaded on the AI HR Assistant page), newest first. null = not loaded. */
export function useCompanyDocuments(enabled = true) {
  const [documents, setDocuments] = useState<CompanyDocument[] | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    ownRequest('/rag/documents')
      .then((list: CompanyDocument[]) => {
        if (cancelled) return;
        const shared = list.filter((d) => d.allowedRoles?.includes('employee'));
        setDocuments(shared.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled]);
  return documents;
}

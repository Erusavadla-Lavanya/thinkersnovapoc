import { useCallback, useEffect, useState } from 'react';
import { apiRequest, ownRequest } from '../../../utils/api';

export interface PersonalDocument {
  id: string;
  type: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export const DOCUMENT_LABELS: Record<string, string> = { aadhaar: 'Aadhaar card', pan: 'PAN card', education: 'Education certificate', other: 'Other document' };
const MAX_BYTES = 3 * 1024 * 1024;

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('This file could not be read'));
    reader.readAsDataURL(file);
  });

/** The employee's own documents, or those of an employee when a company admin opens the profile. */
export function usePersonalDocuments(employeeId?: string) {
  const request = employeeId ? apiRequest : ownRequest;
  const base = employeeId ? `/profile/employees/${employeeId}/documents` : '/profile/me/documents';
  const [documents, setDocuments] = useState<PersonalDocument[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setDocuments(await request(base));
    } catch (err: any) {
      setError(err.message);
    }
  }, [base, request]);
  useEffect(() => void load(), [load]);

  const attempt = async (action: () => Promise<unknown>) => {
    setError('');
    try {
      await action();
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  };

  const upload = (type: string, file: File) => attempt(async () => {
    if (file.size > MAX_BYTES) throw new Error('The file must be smaller than 3 MB');
    await request(base, { method: 'POST', body: JSON.stringify({ type, name: file.name.slice(-120), data: await toBase64(file) }) });
    await load();
  });
  const remove = (id: string) => attempt(async () => {
    await request(`${base}/${id}`, { method: 'DELETE' });
    await load();
  });
  const download = (id: string) => attempt(async () => {
    const { name, mimeType, data } = await request(`${base}/${id}`);
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  });

  return { documents, error, upload, remove, download };
}

import { useState } from 'react';
import { CloudUpload, Download, FileText, Trash2 } from 'lucide-react';
import { Banner } from '../../components/ui';
import { DOCUMENT_LABELS, usePersonalDocuments } from './hooks/usePersonalDocuments';
import { formatDate } from './types';

/** Identity and other personal documents. The employee uploads them; a company admin can only open them. */
export default function MyDocuments({ employeeId, onChanged }: { employeeId?: string; onChanged?: () => void }) {
  const { documents, error, upload, remove, download } = usePersonalDocuments(employeeId);
  const [type, setType] = useState('aadhaar');
  const [busy, setBusy] = useState(false);

  const add = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    if (await upload(type, file)) onChanged?.();
    setBusy(false);
  };
  const erase = async (id: string, name: string) => {
    if (window.confirm(`Delete "${name}"? This cannot be undone.`) && (await remove(id))) onChanged?.();
  };

  return (
    <div className="space-y-3">
      {error && <Banner kind="error">{error}</Banner>}
      {!employeeId && (
        <div className="flex flex-wrap items-end gap-3 rounded-[12px] border border-[var(--border)] bg-slate-50 p-3.5">
          <div className="min-w-[180px] flex-1">
            <label htmlFor="document-type" className="mb-1.5 block text-[12px] font-semibold text-slate-700">Document</label>
            <select id="document-type" className="hrms-input" value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(DOCUMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <label className={`hrms-btn-primary cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}>
            <CloudUpload size={15} /> {busy ? 'Uploading…' : 'Choose File'}
            <input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" disabled={busy} onChange={(e) => { void add(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <p className="w-full text-[11px] text-slate-400">PDF, JPG or PNG up to 3 MB. Files are stored encrypted; only you and your company admin can open them, and every opening is logged.</p>
        </div>
      )}
      {documents?.length === 0 && <p className="py-3 text-center text-[13px] text-slate-400">No personal documents uploaded yet.</p>}
      <ul className="divide-y divide-slate-100">
        {documents?.map((doc) => (
          <li key={doc.id} className="flex items-center gap-3 py-3">
            <span className="hrms-icon-tile !h-8 !w-8 shrink-0 bg-amber-50 text-amber-600"><FileText size={15} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-slate-900">{DOCUMENT_LABELS[doc.type] || doc.type}</span>
              <span className="block truncate text-[11.5px] text-slate-400">{doc.name} · {Math.max(1, Math.round(doc.size / 1024))} KB · {formatDate(doc.createdAt)}</span>
            </span>
            <button type="button" onClick={() => void download(doc.id)} aria-label={`Download ${doc.name}`} title="Download" className="rounded-md p-1.5 text-primary hover:bg-slate-100"><Download size={15} /></button>
            {!employeeId && <button type="button" onClick={() => void erase(doc.id, doc.name)} aria-label={`Delete ${doc.name}`} title="Delete" className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

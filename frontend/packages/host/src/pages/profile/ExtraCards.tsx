import { FileText } from 'lucide-react';
import { NotSetUp, Panel, Pill } from '../../components/ui';
import { categoryLabel, isNew, type CompanyDocument } from '../employee/hooks/useCompanyDocuments';
import { formatDate } from './types';

/** Company documents shared with employees; each opens to show its text. */
export const DocumentsTab = ({ documents }: { documents: CompanyDocument[] | null }) => (
  <Panel title="Company Documents" bodyClassName="px-5 pb-3 pt-2">
    <p className="text-[12px] text-slate-400">Policies and handbooks from your company.</p>
    {!documents && <p className="py-6 text-center text-[13px] text-slate-400">The documents could not be loaded.</p>}
    {documents?.length === 0 && (
      <div className="py-3"><NotSetUp icon={FileText} title="No documents yet">Policies and handbooks your company uploads will appear here.</NotSetUp></div>
    )}
    <div className="divide-y divide-slate-100">
      {documents?.map((doc) => (
        <details key={doc.id} className="group py-3">
          <summary className="flex cursor-pointer list-none items-center gap-3">
            <span className="hrms-icon-tile !h-8 !w-8 shrink-0 bg-emerald-50 text-emerald-600"><FileText size={15} /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-slate-900">{doc.title}</span>
              <span className="block text-[11.5px] text-slate-400">{categoryLabel(doc.category)} · {formatDate(doc.createdAt)}</span>
            </span>
            {isNew(doc) && <Pill tone="green">New</Pill>}
            <span className="text-[12px] font-semibold text-primary group-open:hidden">Read</span>
          </summary>
          <p className="mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-[10px] bg-slate-50 p-4 text-[12.5px] text-slate-700">{doc.content}</p>
        </details>
      ))}
    </div>
  </Panel>
);

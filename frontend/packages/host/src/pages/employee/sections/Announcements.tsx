import { Trash2 } from 'lucide-react';
import { Panel, Pill, type Tone } from '../../../components/ui';
import type { Announcement } from '../../../components/layout/useEmployeeOverview';
import { timeAgo } from '../../../utils/time';
import { categoryLabel, type CompanyDocument } from '../hooks/useCompanyDocuments';

const TONES: Record<string, Tone> = { Performance: 'purple', Policy: 'blue', Event: 'green' };
const DAY = 86_400_000;
const age = (item: Announcement) => Date.now() - new Date(item.createdAt).getTime();

interface Props {
  announcements?: Announcement[];
  documents: CompanyDocument[] | null;
  /** Admins: a button in the title row, the form under it, and deleting. */
  action?: React.ReactNode;
  form?: React.ReactNode;
  onDelete?: (item: Announcement) => void;
}

/** Company announcements. Without any, the newest documents the company shared are shown. */
export default function Announcements({ announcements, documents, action, form, onDelete }: Props) {
  const items: Announcement[] = announcements?.length
    ? announcements
    : (documents || []).map((doc) => ({ id: doc.id, title: doc.title, text: doc.content, tag: categoryLabel(doc.category), createdAt: doc.createdAt }));
  const fresh = items.filter((item) => age(item) < 7 * DAY).length;
  return (
    <Panel title="Company Announcements" actions={<>{action}{fresh > 0 && <Pill tone="rose">{fresh} new</Pill>}</>}>
      {form}
      {items.length === 0 && (
        <p className="py-5 text-center text-[13px] text-slate-400">No announcements yet. New company policies and documents will appear here.</p>
      )}
      <div className="grid gap-3 md:grid-cols-3">
        {items.slice(0, 3).map((item) => (
          <article
            key={item.id}
            className={`rounded-[12px] border px-[14px] py-3 ${age(item) < 2 * DAY ? 'border-blue-200 bg-[#f8fbff]' : 'border-[var(--border)] bg-white'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <h4 className="min-w-0 text-[12.5px] font-semibold leading-5 text-slate-900">{item.title}</h4>
              <Pill small tone={TONES[item.tag] || 'blue'}>{item.tag}</Pill>
            </div>
            <p className="mt-1 line-clamp-2 text-[11.5px] text-slate-500">{item.text}</p>
            <div className="mt-1.5 flex items-center justify-between text-[9.5px] text-slate-400">
              {timeAgo(item.createdAt)}
              {onDelete && announcements?.length ? (
                <button type="button" onClick={() => onDelete(item)} aria-label={`Delete ${item.title}`} title="Delete" className="rounded p-0.5 hover:text-rose-600"><Trash2 size={12} /></button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </Panel>
  );
}

import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { Pill } from '../../components/ui';
import ProfileDialog from './ProfileDialog';
import type { ProfileData } from './types';

/** List of the design with everything that is still missing, opened from "N fields remaining". */
export default function SetupChecklist({ data, onOpen, onClose }: { data: ProfileData; onOpen: (tab: string) => void; onClose: () => void }) {
  const { items, percent } = data.completion;
  return (
    <ProfileDialog label="Finish setting up your profile" onClose={onClose}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[13.5px] font-bold text-slate-900">Profile completion</div>
          <p className="text-[12px] text-slate-400">{items.filter((i) => i.done).length} of {items.length} tasks completed</p>
        </div>
        <span className="text-[22px] font-bold text-primary">{percent}%</span>
      </div>
      <div className="mt-3 flex gap-1.5">
        {items.map((i) => <span key={i.key} className={`h-1.5 flex-1 rounded-full ${i.done ? 'bg-primary' : 'bg-slate-200'}`} />)}
      </div>
      <ul className="mt-4 space-y-2.5">
        {items.map((item) => (
          <li key={item.key} className="flex items-center gap-3 rounded-[12px] border border-[var(--border)] px-4 py-3">
            {item.done ? <CheckCircle2 size={18} className="shrink-0 text-emerald-500" /> : <Circle size={18} className="shrink-0 text-slate-300" />}
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-800">{item.label}</span>
            <Pill tone={item.done ? 'green' : item.required ? 'amber' : 'slate'}>{item.done ? 'Done' : item.required ? 'Required' : 'Optional'}</Pill>
            {!item.done && (item.key === 'photo' ? (
              <span className="text-[11.5px] text-slate-400">Click your photo</span>
            ) : (
              <button type="button" onClick={() => onOpen(item.tab)} className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:underline">
                Add <ArrowRight size={13} />
              </button>
            ))}
          </li>
        ))}
      </ul>
    </ProfileDialog>
  );
}

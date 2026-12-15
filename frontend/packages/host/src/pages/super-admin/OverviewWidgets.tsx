import { useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

/**
 * Category colours for the usage bars, in a fixed order checked for colour-blind separation
 * (blue, green, violet, amber). Each bar also prints its name and value, so colour is never the only cue.
 */
export const SERIES_COLORS = ['#2563eb', '#059669', '#7c3aed', '#d97706'];

export interface QuickAction {
  label: string;
  icon: LucideIcon;
  tone: string;
  path: string;
  state?: unknown;
}

/** Two-column grid of action tiles (same look as the employee dashboard's Quick Actions). */
export function QuickActionGrid({ actions }: { actions: QuickAction[] }) {
  const navigate = useNavigate();
  return (
    <div className="grid grid-cols-2 gap-3">
      {actions.map((a) => {
        const Icon = a.icon;
        return (
          <button
            key={a.label}
            onClick={() => navigate(a.path, a.state ? { state: a.state } : undefined)}
            className="flex flex-col items-center gap-2 rounded-[10px] border border-[var(--border)] bg-white px-3 py-4 text-[12.5px] font-medium text-slate-700 transition hover:border-primary/40 hover:bg-primary/5"
          >
            <span className={`hrms-icon-tile !h-8 !w-8 ${a.tone}`}>
              <Icon size={16} />
            </span>
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

interface MiniBar {
  key: string;
  label: string;
  value: number;
}

/** A row of small labelled bars against one total, e.g. "Attendance 8 · 8/10 companies". */
export function MiniBarRow({ title, items, total, unit }: { title: string; items: MiniBar[]; total: number; unit: string }) {
  return (
    <div>
      <div className="mb-2 text-[11px] font-semibold text-slate-500">{title}</div>
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((item, i) => {
          const color = SERIES_COLORS[i % SERIES_COLORS.length];
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.key} title={`${item.label}: ${item.value} of ${total} ${unit} (${pct}%)`}>
              <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                <span>{item.label}</span>
                <span className="text-slate-700">{item.value}</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, background: color }} />
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {item.value}/{total} {unit}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** "2h ago", "Yesterday", "3 days ago", or a date for anything older than a week. */
export function timeAgo(iso: string, now = Date.now()): string {
  const diffMs = now - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

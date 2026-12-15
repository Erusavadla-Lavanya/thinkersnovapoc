import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

/** Colour sets used by icon tiles and pills (design: blue / green / purple / amber / rose). */
export const TONES = {
  blue: { tile: 'bg-blue-50 text-blue-600', pill: 'text-blue-600 bg-blue-50 border-blue-200' },
  green: { tile: 'bg-emerald-50 text-emerald-600', pill: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  purple: { tile: 'bg-violet-50 text-violet-600', pill: 'text-violet-700 bg-violet-50 border-violet-200' },
  amber: { tile: 'bg-amber-50 text-amber-600', pill: 'text-amber-700 bg-amber-50 border-amber-200' },
  rose: { tile: 'bg-rose-50 text-rose-600', pill: 'text-rose-700 bg-rose-50 border-rose-200' },
  slate: { tile: 'bg-slate-100 text-slate-600', pill: 'text-slate-600 bg-slate-50 border-slate-200' },
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`hrms-pill !border ${TONES[tone].pill}`}>{children}</span>;
}

/** Map common record statuses to a tone. */
export function statusTone(status?: string): Tone {
  switch ((status || '').toLowerCase()) {
    case 'approved':
    case 'paid':
    case 'present':
    case 'active':
    case 'processed':
      return 'green';
    case 'pending':
    case 'draft':
    case 'late':
      return 'amber';
    case 'rejected':
    case 'absent':
    case 'suspended':
    case 'inactive':
      return 'rose';
    default:
      return 'slate';
  }
}

export function StatusPill({ status }: { status?: string }) {
  return (
    <Pill tone={statusTone(status)}>
      <span className="capitalize">{status || 'n/a'}</span>
    </Pill>
  );
}

interface StatCardProps {
  icon: LucideIcon;
  tone?: Tone;
  value: ReactNode;
  label: string;
  badge?: ReactNode;
  badgeTone?: Tone;
}

/** KPI card from the design: icon tile + badge on top, big value, small label. */
export function StatCard({ icon: Icon, tone = 'blue', value, label, badge, badgeTone }: StatCardProps) {
  return (
    <div className="hrms-card p-4">
      <div className="flex items-start justify-between">
        <span className={`hrms-icon-tile ${TONES[tone].tile}`}>
          <Icon size={18} strokeWidth={1.9} />
        </span>
        {badge != null && <Pill tone={badgeTone || tone}>{badge}</Pill>}
      </div>
      <div className="mt-3 text-[22px] font-bold leading-tight tracking-tight text-slate-900">{value}</div>
      <div className="mt-0.5 text-[12px] text-slate-500">{label}</div>
    </div>
  );
}

/** Card with a title row (design: "Quick Actions", "Recent Payslips" ...). */
export function Panel({
  title,
  actions,
  children,
  className = '',
  bodyClassName = 'p-5 pt-3',
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`hrms-card overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          {title && <h3 className="text-[14.5px] font-bold text-slate-900">{title}</h3>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-[20px] font-bold tracking-tight text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Banner({ kind, children }: { kind: 'success' | 'error'; children: ReactNode }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`rounded-[10px] border px-4 py-3 text-[13px] ${
        kind === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      {children}
    </div>
  );
}

/** Shared table look: light header row, roomy cells, row hover. */
export const tableCls = {
  table: 'w-full text-left border-collapse text-[13px]',
  headRow: 'border-b border-[var(--border)] bg-slate-50/80',
  th: 'px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500',
  body: 'divide-y divide-slate-100',
  row: 'transition hover:bg-slate-50/70',
  td: 'px-4 py-3 text-slate-700',
  empty: 'px-4 py-8 text-center text-slate-400',
};

/** Blue gradient banner from the design ("CHECKED IN · Today's Attendance"), in the tenant colour. */
export function HeroBanner({
  eyebrow,
  title,
  subtitle,
  actions,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="hrms-hero relative overflow-hidden rounded-[14px] px-6 py-5 text-white">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {eyebrow}
            </div>
          )}
          <h2 className="mt-1 text-[19px] font-bold">{title}</h2>
          {subtitle && <p className="mt-1 text-[13px] text-white/75">{subtitle}</p>}
          {children}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

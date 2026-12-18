import type { ReactNode } from 'react';

interface Props {
  /** Green dot and text; grey when false. */
  active: boolean;
  status: string;
  place?: string | null;
  facts: [string, ReactNode][];
  action: ReactNode;
}

/** Blue "Today's Attendance" banner of the design, for one employee or a whole company. */
export default function AttendanceHero({ active, status, place, facts, action }: Props) {
  return (
    <div className="hrms-hero relative overflow-hidden rounded-[14px] px-[18px] py-4 text-white">
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className={`flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] ${active ? 'text-emerald-300' : 'text-white/70'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-400' : 'bg-white/50'}`} />
            {status}
          </div>
          <h2 className="mt-1 text-[16.5px] font-semibold leading-6">Today's Attendance{place ? ` — ${place}` : ''}</h2>
          <div className="mt-2 flex flex-wrap gap-x-[22px] gap-y-2">
            {facts.map(([label, value]) => (
              <div key={label}>
                <div className="text-[9.5px] uppercase leading-4 tracking-wider text-white/60">{label}</div>
                <div className="font-mono text-[14px] font-bold leading-5">{value}</div>
              </div>
            ))}
          </div>
        </div>
        {action}
      </div>
    </div>
  );
}

import { useState } from 'react';

/**
 * Small single-series charts for the platform overview. One measure per chart, so one hue:
 * the company theme colour (`bg-primary`). Values are printed as text (never colour alone),
 * every mark has a hover tooltip, and the monthly chart has a table view.
 */

interface ColumnDatum {
  key: string;
  label: string;
  value: number;
}

/** Vertical columns, e.g. companies added per month. */
export function ColumnChart({ data, unit }: { data: ColumnDatum[]; unit: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (asTable) {
    return (
      <div>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-1.5 font-semibold">Month</th>
              <th className="py-1.5 text-right font-semibold">{unit}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.key} className="border-t border-slate-100">
                <td className="py-1.5 text-slate-700">{d.label}</td>
                <td className="py-1.5 text-right font-semibold text-slate-900">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ViewToggle asTable onToggle={() => setAsTable(false)} />
      </div>
    );
  }

  return (
    <div>
      <div className="relative h-44" role="img" aria-label={`${unit} per month: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
        {/* recessive gridlines at 0, 50% and 100% of the max */}
        {[0, 0.5, 1].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${f * 100}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end gap-2">
          {data.map((d) => (
            <div
              key={d.key}
              className="relative flex h-full flex-1 cursor-default items-end justify-center"
              onMouseEnter={() => setHover(d.key)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === d.key && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11.5px] text-white shadow">
                  {d.label}: <strong>{d.value}</strong> {unit.toLowerCase()}
                </div>
              )}
              <div className="flex w-full max-w-[34px] flex-col items-center justify-end" style={{ height: '100%' }}>
                {d.value > 0 && <span className="mb-1 text-[11px] font-semibold text-slate-700">{d.value}</span>}
                <div
                  className={`w-full rounded-t-[4px] bg-primary transition-opacity ${hover && hover !== d.key ? 'opacity-50' : ''}`}
                  style={{ height: `${(d.value / max) * 82}%`, minHeight: d.value > 0 ? 3 : 0 }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-2 border-t border-slate-200 pt-1.5">
        {data.map((d) => (
          <div key={d.key} className="flex-1 text-center text-[11px] text-slate-500">{d.label.split(' ')[0]}</div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-[12px] text-slate-500">
        <span>{total} in the last {data.length} months</span>
        <ViewToggle asTable={false} onToggle={() => setAsTable(true)} />
      </div>
    </div>
  );
}

function ViewToggle({ asTable, onToggle }: { asTable: boolean; onToggle: () => void }) {
  return (
    <button type="button" onClick={onToggle} className="text-[12px] font-semibold text-primary hover:underline">
      {asTable ? 'View as chart' : 'View as table'}
    </button>
  );
}

interface BarDatum {
  key: string;
  label: string;
  value: number;
  note?: string;
}

/** Horizontal bars measured against a total, e.g. "8 of 10 companies use Attendance". */
export function BarList({ data, total, unit }: { data: BarDatum[]; total: number; unit: string }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <ul className="space-y-3.5">
      {data.map((d) => {
        const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
        return (
          <li key={d.key} className="relative" onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)}>
            <div className="mb-1 flex items-baseline justify-between text-[13px]">
              <span className="font-semibold text-slate-800">{d.label}</span>
              <span className="text-slate-600">
                <strong className="text-slate-900">{d.value}</strong> of {total} {unit} · {pct}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-[4px] bg-slate-100">
              <div className="h-full rounded-[4px] bg-primary" style={{ width: `${pct}%` }} />
            </div>
            {d.note && <div className="mt-0.5 text-[11.5px] text-slate-400">{d.note}</div>}
            {hover === d.key && (
              <div className="pointer-events-none absolute -top-7 right-0 z-10 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-[11.5px] text-white shadow">
                {d.label}: {d.value} {unit} ({pct}%)
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

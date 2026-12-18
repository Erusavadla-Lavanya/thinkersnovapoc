import { TONES, type Tone } from '../../components/ui';
import { monthDay, tenure, type ProfileData } from './types';

/** The three national holidays of India; a company holiday calendar is not part of this app. */
function nextHoliday(now = new Date()): string {
  const holidays: [string, number, number][] = [['Republic Day', 0, 26], ['Independence Day', 7, 15], ['Gandhi Jayanti', 9, 2]];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [name, month, day] = holidays.find(([, m, d]) => new Date(now.getFullYear(), m, d) >= today) || holidays[0];
  return `${name} – ${new Date(2000, month, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

/** Coloured fact list under the employee's card. */
export default function QuickOverview({ data, modules }: { data: ProfileData; modules: string[] }) {
  const { employee, profile, stats, completion } = data;
  if (!employee) return null;
  const reports = data.directReports?.length || 0;
  const tasks = completion.items.filter((i) => i.required && !i.done).length;
  const rows: [string, string, Tone][] = [
    ['Profile Completion', `${completion.percent}%`, 'blue'],
    ['Work Anniversary', monthDay(employee.joinedAt), 'amber'],
    ['Years in Company', tenure(employee.joinedAt), 'slate'],
    ['Reporting Team', `${reports} member${reports === 1 ? '' : 's'}`, 'slate'],
    ['Open Requests', modules.includes('leave') ? `${stats.pendingRequests} pending` : 'Not set up', 'amber'],
    ['Pending Tasks', `${tasks} task${tasks === 1 ? '' : 's'}`, 'rose'],
    ['Next Holiday', stats.nextHoliday || nextHoliday(), 'green'],
    ['Birthday', monthDay(profile?.dateOfBirth) || 'Not provided', 'purple'],
  ];
  return (
    <div className="hrms-card p-4">
      <h4 className="mb-3 text-[13px] font-semibold text-slate-900">Quick Overview</h4>
      <dl className="space-y-2">
        {rows.map(([label, value, tone]) => (
          <div key={label} className={`flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2 ${TONES[tone].pill}`}>
            <dt className="text-[10px] text-slate-500">{label}</dt>
            <dd className={`text-right text-[11px] font-bold leading-[18px] ${tone === 'slate' ? 'text-slate-900' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

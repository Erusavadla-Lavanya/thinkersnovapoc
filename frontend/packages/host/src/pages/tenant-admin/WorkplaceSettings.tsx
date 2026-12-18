import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useWorkplace, type Policy } from './hooks/useWorkplace';

const LEAVE = [['casual', 'Casual'], ['sick', 'Sick'], ['annual', 'Earned'], ['optional', 'Optional']] as const;
const LABEL = 'mb-1.5 block text-[12.5px] font-semibold text-slate-700';

function PolicyForm({ start, onSave }: { start: Policy; onSave: (policy: Policy) => Promise<boolean> }) {
  const [policy, setPolicy] = useState(start);
  const setHoliday = (index: number, change: object) => setPolicy({ ...policy, holidays: policy.holidays.map((h, i) => (i === index ? { ...h, ...change } : h)) });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void onSave(policy); }} className="hrms-card space-y-4 p-6">
      <h3 className="text-[15px] font-bold text-slate-900">Working Hours, Leave &amp; Holidays</h3>
      <div>
        <label htmlFor="workday-end" className={LABEL}>End of the working day</label>
        <input id="workday-end" type="time" required className="hrms-input !w-40" value={policy.workdayEnd} onChange={(e) => setPolicy({ ...policy, workdayEnd: e.target.value })} />
      </div>
      <fieldset>
        <legend className={LABEL}>Leave days per year (April to March)</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LEAVE.map(([key, label]) => (
            <label key={key} className="text-[11.5px] text-slate-500">
              {label}
              <input type="number" min={0} max={365} required className="hrms-input mt-1" value={policy.leaveAllowances[key]} onChange={(e) => setPolicy({ ...policy, leaveAllowances: { ...policy.leaveAllowances, [key]: Number(e.target.value) } })} />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className={LABEL}>Company holidays</legend>
        {policy.holidays.map((holiday, i) => (
          <div key={i} className="flex gap-2">
            <input required minLength={2} maxLength={60} aria-label="Holiday name" placeholder="Holiday" className="hrms-input" value={holiday.name} onChange={(e) => setHoliday(i, { name: e.target.value })} />
            <input required type="date" aria-label="Holiday date" className="hrms-input !w-44" value={holiday.date} onChange={(e) => setHoliday(i, { date: e.target.value })} />
            <button type="button" aria-label={`Remove ${holiday.name || 'holiday'}`} onClick={() => setPolicy({ ...policy, holidays: policy.holidays.filter((_, n) => n !== i) })} className="rounded-md p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
          </div>
        ))}
        <button type="button" onClick={() => setPolicy({ ...policy, holidays: [...policy.holidays, { name: '', date: '' }] })} className="hrms-btn-secondary"><Plus size={14} /> Add holiday</button>
      </fieldset>
      <button type="submit" className="hrms-btn-primary !px-4 !py-2">Save Changes</button>
    </form>
  );
}

/** Company rules behind the employee pages. Announcements are written on the dashboard. */
export default function WorkplaceSettings(deps: { setSuccess: (v: string) => void; setError: (v: string) => void }) {
  const { policy, savePolicy } = useWorkplace(deps);
  return <div className="max-w-2xl">{policy && <PolicyForm start={policy} onSave={savePolicy} />}</div>;
}

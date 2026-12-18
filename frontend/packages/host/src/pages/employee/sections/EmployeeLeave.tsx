import { ArrowRight } from 'lucide-react';
import { PageHeader, Panel, StatusPill, tableCls } from '../../../components/ui';
import { leaveDays, leaveLabel } from '../attendance';

interface Props {
  leaves: any[];
  leaveStart: string;
  setLeaveStart: (value: string) => void;
  leaveEnd: string;
  setLeaveEnd: (value: string) => void;
  leaveType: string;
  setLeaveType: (value: string) => void;
  onApply: (e: React.FormEvent) => void;
}

export default function EmployeeLeave({ leaves, leaveStart, setLeaveStart, leaveEnd, setLeaveEnd, leaveType, setLeaveType, onApply }: Props) {
  return (
    <div className="space-y-5">
      <PageHeader title="Leaves" subtitle="Apply for leave and track your requests." />
      <div className="grid gap-5 lg:grid-cols-3">
        <form onSubmit={onApply} className="hrms-card space-y-4 p-5 lg:col-span-1">
          <h3 className="text-[14.5px] font-bold text-slate-900">Apply for Leave</h3>
          <div>
            <label htmlFor="leave-start" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Start Date</label>
            <input id="leave-start" type="date" className="hrms-input" value={leaveStart} onChange={(e) => setLeaveStart(e.target.value)} />
          </div>
          <div>
            <label htmlFor="leave-end" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">End Date</label>
            <input id="leave-end" type="date" className="hrms-input" value={leaveEnd} min={leaveStart || undefined} onChange={(e) => setLeaveEnd(e.target.value)} />
          </div>
          <div>
            <label htmlFor="leave-type" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Leave Type</label>
            <select id="leave-type" className="hrms-input" value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
              <option value="annual">Earned Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="casual">Casual Leave</option>
              <option value="optional">Optional Leave</option>
            </select>
          </div>
          <button type="submit" className="hrms-btn-primary w-full">
            <ArrowRight size={15} />
            Submit Request
          </button>
        </form>

        <Panel title="Leave Applications" className="lg:col-span-2" bodyClassName="pt-3">
          <div className="overflow-x-auto">
            <table className={tableCls.table}>
              <thead>
                <tr className={tableCls.headRow}>
                  <th className={tableCls.th}>Dates</th>
                  <th className={tableCls.th}>Type</th>
                  <th className={tableCls.th}>Days</th>
                  <th className={`${tableCls.th} text-center`}>Status</th>
                </tr>
              </thead>
              <tbody className={tableCls.body}>
                {leaves.map((l: any) => (
                  <tr key={l.id} className={tableCls.row}>
                    <td className={`${tableCls.td} font-mono`}>
                      {new Date(l.startDate).toLocaleDateString()} → {new Date(l.endDate).toLocaleDateString()}
                    </td>
                    <td className={`${tableCls.td} capitalize`}>{leaveLabel(l.type)}</td>
                    <td className={tableCls.td}>{leaveDays(l)}</td>
                    <td className={`${tableCls.td} text-center`}><StatusPill status={l.status} /></td>
                  </tr>
                ))}
                {leaves.length === 0 && (
                  <tr><td colSpan={4} className={tableCls.empty}>No leave applications found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}

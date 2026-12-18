import { Clock } from 'lucide-react';
import { PageHeader, Panel, Pill, StatusPill, tableCls } from '../../../components/ui';
import ClockButton from '../ClockButton';
import { activeLogOf, hoursLogged as hoursOf, timeOf } from '../attendance';

interface Props {
  attendanceLogs: any[];
  isCheckedIn: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

export default function EmployeeAttendance({ attendanceLogs, isCheckedIn, onCheckIn, onCheckOut }: Props) {
  const activeLog = activeLogOf(attendanceLogs);
  const hoursLogged = hoursOf(activeLog);
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance" subtitle="Clock in and out, and review your attendance history." />
      <div className="hrms-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className={`hrms-icon-tile ${isCheckedIn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
            <Clock size={18} />
          </span>
          <div>
            <h3 className="text-[14.5px] font-bold text-slate-900">Self Clock-In / Out</h3>
            <p className="text-[13px] text-slate-500">
              {isCheckedIn ? `Clocked in${activeLog ? ` at ${timeOf(activeLog.checkIn)} · ${hoursLogged}` : ''}` : 'You are currently clocked out.'}
            </p>
          </div>
        </div>
        <ClockButton isCheckedIn={isCheckedIn} onCheckIn={onCheckIn} onCheckOut={onCheckOut} />
      </div>

      <Panel title="Recent Attendance History" bodyClassName="pt-3">
        <div className="overflow-x-auto">
          <table className={tableCls.table}>
            <thead>
              <tr className={tableCls.headRow}>
                <th className={tableCls.th}>Check In</th>
                <th className={tableCls.th}>Check Out</th>
                <th className={tableCls.th}>Status</th>
                <th className={tableCls.th}>Notes</th>
              </tr>
            </thead>
            <tbody className={tableCls.body}>
              {attendanceLogs.map((log: any) => (
                <tr key={log.id} className={tableCls.row}>
                  <td className={`${tableCls.td} font-mono`}>{new Date(log.checkIn).toLocaleString()}</td>
                  <td className={`${tableCls.td} font-mono`}>
                    {log.checkOut ? new Date(log.checkOut).toLocaleString() : <Pill tone="green">Active</Pill>}
                  </td>
                  <td className={tableCls.td}><StatusPill status={log.status} /></td>
                  <td className={`${tableCls.td} text-slate-500`}>{log.notes || '—'}</td>
                </tr>
              ))}
              {attendanceLogs.length === 0 && (
                <tr><td colSpan={4} className={tableCls.empty}>No attendance logged yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

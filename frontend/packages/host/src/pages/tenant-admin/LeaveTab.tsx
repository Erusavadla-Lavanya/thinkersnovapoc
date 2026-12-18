import { CalendarCheck, CalendarX, Hourglass, RefreshCw } from 'lucide-react';
import { PageHeader, StatCard, StatusPill } from '../../components/ui';
import EmployeeCell from './EmployeeCell';
import { leaveLabel } from '../employee/attendance';

export default function LeaveTab(props: any) {
  const { leaveRequests, employees, fetchLeaveRequests, handleUpdateLeaveStatus } : any = props;
  const count = (status: string) => leaveRequests.filter((l: any) => l.status === status).length;
  return (
        <div className="space-y-5">
          <PageHeader title="Leaves" subtitle="Review, approve, or reject employee leave requests." actions={<>
            <button 
              onClick={fetchLeaveRequests}
              className="hrms-btn-secondary"
            >
              <RefreshCw size={14} /> Refresh Requests
            </button>
          </>} />
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={Hourglass} tone="amber" value={count('pending')} label="Pending Requests" badge={count('pending') ? 'Action' : undefined} />
            <StatCard icon={CalendarCheck} tone="green" value={count('approved')} label="Approved" />
            <StatCard icon={CalendarX} tone="rose" value={count('rejected')} label="Rejected" />
          </div>

          <div className="hrms-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Employee Details</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Leave Period</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Category</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">Approvals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaveRequests.map((l: any) => {
                  const emp = employees.find((e: any) => e.id === l.employeeId);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/70 transition">
                      <EmployeeCell employee={emp} fallback={l.employeeId} />
                      <td className="p-4 font-mono text-slate-700">
                        {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}
                      </td>
                      <td className="p-4 capitalize text-slate-800">{leaveLabel(l.type)}</td>
                      <td className="p-4">
                        <StatusPill status={l.status} />
                      </td>
                      <td className="p-4 text-center">
                        {l.status === 'pending' ? (
                          <div className="flex justify-center gap-1.5">
                            <button 
                              onClick={() => handleUpdateLeaveStatus(l.id, 'approved')}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs hover:bg-emerald-700 transition font-semibold"
                            >
                              Approve
                            </button>
                            <button 
                              onClick={() => handleUpdateLeaveStatus(l.id, 'rejected')}
                              className="px-2.5 py-1 bg-rose-600 text-white rounded text-xs hover:bg-rose-700 transition font-semibold"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 capitalize">Decision made ({l.status})</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {leaveRequests.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">No leave applications found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
  );
}

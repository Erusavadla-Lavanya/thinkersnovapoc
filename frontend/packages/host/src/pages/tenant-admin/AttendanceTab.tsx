import { Clock, Edit, RefreshCw, Trash2, UserCheck, Users } from 'lucide-react';
import { PageHeader, StatCard, StatusPill } from '../../components/ui';
import EmployeeCell from './EmployeeCell';

export default function AttendanceTab(props: any) {
  const { attendanceLogs, employees, fetchAttendanceLogs, handleCheckOutAttendance, handleDeleteAttendance, handleUpdateAttendanceNotes } : any = props;
  const today = attendanceLogs.filter((log: any) => new Date(log.checkIn).toDateString() === new Date().toDateString());
  return (
        <div className="space-y-5">
          <PageHeader title="Attendance" subtitle="Review, checkout, and audit active employee work sessions." actions={<>
            <button 
              onClick={fetchAttendanceLogs}
              className="hrms-btn-secondary"
            >
              <RefreshCw size={14} /> Refresh Logs
            </button>
          </>} />
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={UserCheck} tone="green" value={new Set(today.map((log: any) => log.employeeId)).size} label="Checked-In Today" badge="Today" />
            <StatCard icon={Clock} tone="blue" value={attendanceLogs.filter((log: any) => !log.checkOut).length} label="Active Sessions" />
            <StatCard icon={Users} tone="purple" value={employees.length} label="Employees" />
          </div>

          <div className="hrms-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Employee Details</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Check In Time</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Check Out Time</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Session Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Notes & Comments</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendanceLogs.map((log: any) => {
                  const emp = employees.find((e: any) => e.id === log.employeeId);
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition">
                      <EmployeeCell employee={emp} fallback={log.employeeId} />
                      <td className="p-4 font-mono text-slate-700">{new Date(log.checkIn).toLocaleString()}</td>
                      <td className="p-4 font-mono text-slate-700">
                        {log.checkOut ? new Date(log.checkOut).toLocaleString() : <span className="text-blue-600 font-semibold flex items-center gap-1 animate-pulse">Active Session...</span>}
                      </td>
                      <td className="p-4">
                        <StatusPill status={log.status} />
                      </td>
                      <td className="p-4 text-slate-600 italic max-w-xs truncate" title={log.notes || ''}>
                        {log.notes || <span className="text-slate-300">No notes</span>}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex justify-center gap-1">
                          {!log.checkOut && (
                            <button 
                              onClick={() => handleCheckOutAttendance(log.id)}
                              className="px-2 py-1 bg-amber-600 text-white rounded text-xs hover:bg-amber-700 transition font-semibold"
                            >
                              Checkout
                            </button>
                          )}
                          <button 
                            onClick={() => handleUpdateAttendanceNotes(log.id)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
                            title="Edit Notes"
                          >
                            <Edit size={14} />
                          </button>
                          <button 
                            onClick={() => handleDeleteAttendance(log.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition"
                            title="Delete Record"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {attendanceLogs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">No attendance records found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
  );
}

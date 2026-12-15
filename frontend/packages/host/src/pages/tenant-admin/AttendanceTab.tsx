import { 
  Building, Users, Layers, Sliders, BarChart2, Plus, 
  Trash2, Edit, Save, X, ToggleLeft, ToggleRight, 
  RefreshCw, CheckCircle, AlertTriangle, Play, Square, Calendar, FileText
} from 'lucide-react';

export default function AttendanceTab(props: any) {
  const { attendanceLogs, employees, fetchAttendanceLogs, handleCheckOutAttendance, handleDeleteAttendance, handleUpdateAttendanceNotes } : any = props;
  return (
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b pb-4">
            <div>
              <h3 className="text-[20px] font-bold tracking-tight text-slate-900">Attendance Terminals & Logs</h3>
              <p className="text-slate-500 text-sm mt-0.5">Review, checkout, and audit active employee work sessions.</p>
            </div>
            <button 
              onClick={fetchAttendanceLogs}
              className="hrms-btn-secondary"
            >
              <RefreshCw size={14} /> Refresh Logs
            </button>
          </div>

          <div className="hrms-card overflow-hidden">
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
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">{emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown Employee'}</div>
                        <div className="text-xs text-slate-500 font-mono">{emp?.employeeCode || log.employeeId}</div>
                      </td>
                      <td className="p-4 font-mono text-slate-700">{new Date(log.checkIn).toLocaleString()}</td>
                      <td className="p-4 font-mono text-slate-700">
                        {log.checkOut ? new Date(log.checkOut).toLocaleString() : <span className="text-blue-600 font-semibold flex items-center gap-1 animate-pulse">Active Session...</span>}
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${log.status === 'present' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : log.status === 'late' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                          {log.status}
                        </span>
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

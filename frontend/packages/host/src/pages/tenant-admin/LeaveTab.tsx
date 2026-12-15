import { 
  Building, Users, Layers, Sliders, BarChart2, Plus, 
  Trash2, Edit, Save, X, ToggleLeft, ToggleRight, 
  RefreshCw, CheckCircle, AlertTriangle, Play, Square, Calendar, FileText
} from 'lucide-react';

export default function LeaveTab(props: any) {
  const { leaveRequests, employees, fetchLeaveRequests, handleUpdateLeaveStatus } : any = props;
  return (
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b pb-4">
            <div>
              <h3 className="text-[20px] font-bold tracking-tight text-slate-900">Leave Applications & Planner</h3>
              <p className="text-slate-500 text-sm mt-0.5">Review, approve, or reject employee leave requests.</p>
            </div>
            <button 
              onClick={fetchLeaveRequests}
              className="hrms-btn-secondary"
            >
              <RefreshCw size={14} /> Refresh Requests
            </button>
          </div>

          <div className="hrms-card overflow-hidden">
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
                      <td className="p-4">
                        <div className="font-semibold text-slate-900">{emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown Employee'}</div>
                        <div className="text-xs text-slate-500 font-mono">{emp?.employeeCode || l.employeeId}</div>
                      </td>
                      <td className="p-4 font-mono text-slate-700">
                        {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}
                      </td>
                      <td className="p-4 capitalize text-slate-800">{l.type}</td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${l.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : l.status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                          {l.status}
                        </span>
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

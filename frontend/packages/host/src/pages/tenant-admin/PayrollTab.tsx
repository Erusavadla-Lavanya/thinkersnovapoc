import { CheckCircle, DollarSign, Hourglass, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { PageHeader, StatCard, StatusPill } from '../../components/ui';
import EmployeeCell from './EmployeeCell';

const monthOf = (p: any) => new Date(p.period).toLocaleString('default', { month: 'short', year: 'numeric' });

export default function PayrollTab(props: any) {
  const { payrolls, employees, selectedEmployeeId, setSelectedEmployeeId, payrollMonth, setPayrollMonth, payrollYear, setPayrollYear, payrollGross, setPayrollGross, payrollDeductions, setPayrollDeductions, showPayrollForm, setShowPayrollForm, fetchPayrolls, handleCreatePayroll, handleMarkPayrollPaid, handleDeletePayroll } : any = props;
  const newest = [...payrolls].sort((a: any, b: any) => new Date(b.period).getTime() - new Date(a.period).getTime())[0];
  const latest = newest ? payrolls.filter((p: any) => monthOf(p) === monthOf(newest)) : [];
  return (
        <div className="space-y-5">
          <PageHeader title="Payroll" subtitle="Calculate payouts, generate payslips, and dispatch monthly wages." actions={<>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowPayrollForm(!showPayrollForm)}
                className="hrms-btn-primary !py-2"
              >
                <Plus size={16} /> Process Payroll
              </button>
              <button 
                onClick={fetchPayrolls}
                className="hrms-btn-secondary"
              >
                <RefreshCw size={14} /> Refresh Ledger
              </button>
            </div>
          </>} />
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={DollarSign} tone="green" value={`₹${latest.reduce((sum: number, p: any) => sum + p.netAmount, 0).toLocaleString()}`} label="Last Payroll" badge={latest[0] && monthOf(latest[0])} />
            <StatCard icon={CheckCircle} tone="blue" value={payrolls.filter((p: any) => p.status === 'paid').length} label="Payslips Paid" />
            <StatCard icon={Hourglass} tone="amber" value={payrolls.filter((p: any) => p.status !== 'paid').length} label="Waiting for Payment" />
          </div>

          {showPayrollForm && (
            <form onSubmit={handleCreatePayroll} className="bg-slate-50 border p-5 rounded-[14px] space-y-4 max-w-2xl shadow-inner">
              <h4 className="font-bold text-slate-800">Generate Payout Sheet</h4>
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Select Employee</label>
                  <select 
                    className="w-full p-2 border rounded bg-white"
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  >
                    <option value="">-- Choose Employee --</option>
                    {employees.map((emp: any) => (
                      <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.employeeCode})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Month</label>
                    <select className="hrms-input !py-2" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)}>
                      {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => (
                        <option key={m} value={m}>{new Date(2026, parseInt(m) - 1).toLocaleString('default', { month: 'long' })}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Year</label>
                    <select className="hrms-input !py-2" value={payrollYear} onChange={(e) => setPayrollYear(e.target.value)}>
                      <option value="2026">2026</option>
                      <option value="2027">2027</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Gross Amount (INR)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 85000" 
                    className="hrms-input !py-2"
                    value={payrollGross}
                    onChange={(e) => setPayrollGross(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Deductions (INR)</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 5000" 
                    className="hrms-input !py-2"
                    value={payrollDeductions}
                    onChange={(e) => setPayrollDeductions(e.target.value)}
                  />
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm flex justify-between items-center">
                <span className="font-semibold text-blue-900">Estimated Net Payout:</span>
                <span className="font-extrabold text-blue-950 text-lg">
                  ₹ {((parseFloat(payrollGross) || 0) - (parseFloat(payrollDeductions) || 0)).toLocaleString()}
                </span>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="bg-blue-600 text-white font-semibold py-1.5 px-3 rounded hover:bg-blue-700 transition text-sm">Save & Process</button>
                <button type="button" onClick={() => setShowPayrollForm(false)} className="hrms-btn-secondary">Cancel</button>
              </div>
            </form>
          )}

          <div className="hrms-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-[var(--border)]">
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Employee Details</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Month Period</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Salary</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Deductions</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Net Wage</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Payout Status</th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrolls.map((p: any) => {
                  const emp = employees.find((e: any) => e.id === p.employeeId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <EmployeeCell employee={emp} fallback={p.employeeId} />
                      <td className="p-4 font-semibold text-slate-700">
                        {new Date(p.period).toLocaleString('default', { month: 'long', year: 'numeric' })}
                      </td>
                      <td className="p-4 text-slate-600">₹ {p.grossAmount.toLocaleString()}</td>
                      <td className="p-4 text-slate-600">₹ {p.deductions.toLocaleString()}</td>
                      <td className="p-4 text-primary font-bold">₹ {p.netAmount.toLocaleString()}</td>
                      <td className="p-4">
                        <StatusPill status={p.status} />
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex justify-center gap-1.5">
                          {p.status !== 'paid' && (
                            <button 
                              onClick={() => handleMarkPayrollPaid(p.id)}
                              className="px-2 py-1 bg-emerald-600 text-white rounded text-xs hover:bg-emerald-700 transition font-semibold"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button 
                            onClick={() => handleDeletePayroll(p.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded transition"
                            title="Delete Ledger Check"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {payrolls.length === 0 && (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">No payroll checks compiled in ledger.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
  );
}

import { Shield, Users, Layers, Terminal, ToggleLeft, ToggleRight, Mail, Plus, RefreshCw, Edit, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

export default function ModulesTab(props: any) {
  return (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="hrms-card p-5 transition hover:border-primary/30">
            <div className="h-10 w-10 bg-blue-100 text-blue-600 flex items-center justify-center rounded-lg mb-4">
              <Users size={22} />
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">Attendance Tracker</h3>
            <p className="text-slate-500 text-sm mt-2">Allows employees to log clock-in/out. Enables managers to audit timesheets.</p>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-1 rounded-full border border-blue-100">Standard Module</span>
              <span className="text-slate-400 font-medium">Global Status: Active</span>
            </div>
          </div>

          <div className="hrms-card p-5 transition hover:border-primary/30">
            <div className="h-10 w-10 bg-emerald-100 text-emerald-600 flex items-center justify-center rounded-lg mb-4">
              <Mail size={22} />
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">Leave Planner</h3>
            <p className="text-slate-500 text-sm mt-2">Apply for leaves, track approval flow, and review personal leave balances.</p>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="bg-blue-50 text-blue-700 font-semibold px-2 py-1 rounded-full border border-blue-100">Standard Module</span>
              <span className="text-slate-400 font-medium">Global Status: Active</span>
            </div>
          </div>

          <div className="hrms-card p-5 transition hover:border-primary/30">
            <div className="h-10 w-10 bg-amber-100 text-amber-600 flex items-center justify-center rounded-lg mb-4">
              <Layers size={22} />
            </div>
            <h3 className="text-[15px] font-bold text-slate-900">Payroll & Slips</h3>
            <p className="text-slate-500 text-sm mt-2">Manage base salaries, calculate deductions, and generate payslips.</p>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="bg-purple-50 text-purple-700 font-semibold px-2 py-1 rounded-full border border-purple-100">Premium Module</span>
              <span className="text-slate-400 font-medium">Global Status: Active</span>
            </div>
          </div>
        </div>
  );
}

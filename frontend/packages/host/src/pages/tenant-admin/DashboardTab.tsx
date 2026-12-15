import { 
  Building, Users, Layers, Sliders, BarChart2, Plus, 
  Trash2, Edit, Save, X, ToggleLeft, ToggleRight, 
  RefreshCw, CheckCircle, AlertTriangle, Play, Square, Calendar, FileText
} from 'lucide-react';
import { StatCard } from '../../components/ui';

export default function DashboardTab(props: any) {
  const { kpis, modulesMap } : any = props;
  return (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={Users} tone="blue" value={kpis.employeeCount} label="Total Staff Strength" badge="Directory" />
            <StatCard icon={CheckCircle} tone="green" value={kpis.activeTodayCount} label="Checked-In Today" badge="Today" />
            <StatCard icon={FileText} tone="purple" value={`₹ ${kpis.totalPayrollBudget.toLocaleString()}`} label="Payroll Net Payout" badge="Monthly" />
          </div>

          <div className="hrms-card p-6 space-y-4">
            <h3 className="text-[15px] font-bold text-slate-900">Active Enabled Modules</h3>
            <div className="flex flex-wrap gap-4">
              <div className={`p-4 border rounded-xl flex items-center gap-3 transition ${modulesMap.attendance ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-400 bg-slate-50'}`}>
                <div className={`h-3 w-3 rounded-full ${modulesMap.attendance ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                <div>
                  <div className="font-bold text-sm">Attendance Logging</div>
                  <div className="text-xs">Self check-in terminals enabled</div>
                </div>
              </div>
              <div className={`p-4 border rounded-xl flex items-center gap-3 transition ${modulesMap.leave ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-400 bg-slate-50'}`}>
                <div className={`h-3 w-3 rounded-full ${modulesMap.leave ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                <div>
                  <div className="font-bold text-sm">Leave Management</div>
                  <div className="text-xs">Annual & sick leave flows enabled</div>
                </div>
              </div>
              <div className={`p-4 border rounded-xl flex items-center gap-3 transition ${modulesMap.payroll ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-400 bg-slate-50'}`}>
                <div className={`h-3 w-3 rounded-full ${modulesMap.payroll ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                <div>
                  <div className="font-bold text-sm">Payroll Processing</div>
                  <div className="text-xs">Automatic draft payout processing</div>
                </div>
              </div>
            </div>
          </div>
        </div>
  );
}

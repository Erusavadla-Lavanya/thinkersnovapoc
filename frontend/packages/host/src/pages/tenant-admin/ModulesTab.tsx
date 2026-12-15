import {
  Building, Users, Layers, Sliders, BarChart2, Plus,
  Trash2, Edit, Save, X, ToggleLeft, ToggleRight,
  RefreshCw, CheckCircle, AlertTriangle, Play, Square, Calendar, FileText
} from 'lucide-react';

export default function ModulesTab(props: any) {
  const { modulesMap, handleToggleModule } : any = props;
  return (
        <div className="space-y-4">
          <h3 className="text-[20px] font-bold tracking-tight text-slate-900">Enable/Disable Company Modules</h3>
          <p className="text-slate-500 text-sm">Toggle modules to enable or restrict feature access for employees inside your tenant boundary.</p>

          <div className="grid gap-6 max-w-3xl">
            <div className="hrms-card p-5 flex items-center justify-between">
              <div>
                <h4 className="text-[15px] font-bold text-slate-900">Attendance Tracking Terminal</h4>
                <p className="text-slate-500 text-sm mt-1">Allows employees to self check-in/out and record attendance.</p>
              </div>
              <button
                onClick={() => handleToggleModule('attendance')}
                className="text-blue-600 focus:outline-none transition"
              >
                {modulesMap.attendance ? <ToggleRight size={38} className="text-blue-600" /> : <ToggleLeft size={38} className="text-slate-400" />}
              </button>
            </div>

            <div className="hrms-card p-5 flex items-center justify-between">
              <div>
                <h4 className="text-[15px] font-bold text-slate-900">Leave Planner</h4>
                <p className="text-slate-500 text-sm mt-1">Allows employees to request leave applications and review vacation balances.</p>
              </div>
              <button
                onClick={() => handleToggleModule('leave')}
                className="text-blue-600 focus:outline-none transition"
              >
                {modulesMap.leave ? <ToggleRight size={38} className="text-blue-600" /> : <ToggleLeft size={38} className="text-slate-400" />}
              </button>
            </div>

            <div className="hrms-card p-5 flex items-center justify-between">
              <div>
                <h4 className="text-[15px] font-bold text-slate-900">Payroll & Slips</h4>
                <p className="text-slate-500 text-sm mt-1">Allows employees read-only access to their monthly payslips.</p>
              </div>
              <button
                onClick={() => handleToggleModule('payroll')}
                className="text-blue-600 focus:outline-none transition"
              >
                {modulesMap.payroll ? <ToggleRight size={38} className="text-blue-600" /> : <ToggleLeft size={38} className="text-slate-400" />}
              </button>
            </div>
          </div>
        </div>
  );
}

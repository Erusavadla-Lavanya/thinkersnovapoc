import { Shield, Users, Layers, Terminal, ToggleLeft, ToggleRight, Mail, Plus, RefreshCw, Edit, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

export default function RegisterTenantForm(props: any) {
  const { companyName, setCompanyName, domain, setDomain, adminEmail, setAdminEmail, password, setPassword, plan, setPlan, handleCreateTenant, error, submitting } : any = props;
  return (
            <form onSubmit={handleCreateTenant} className="bg-slate-50 border p-6 rounded-[14px] space-y-4 shadow-inner max-w-2xl">
              <h3 className="text-lg font-bold text-slate-800">Register New Company Tenant</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Company Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Wayne Enterprises" 
                    className="hrms-input !py-2"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Unique Domain</label>
                  <input 
                    type="text" 
                    placeholder="e.g. wayne.com" 
                    className="hrms-input !py-2"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Tenant Admin Email</label>
                  <input 
                    type="email" 
                    placeholder="e.g. admin@company.com" 
                    className="hrms-input !py-2"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Admin Password (Optional)</label>
                  <input 
                    type="password" 
                    placeholder="Min 8 characters, or leave blank" 
                    className="hrms-input !py-2"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-semibold text-slate-700 mb-1.5">Subscription Plan</label>
                  <select 
                    className="w-full p-2 border rounded-lg bg-white"
                    value={plan}
                    onChange={(e) => setPlan(e.target.value)}
                  >
                    <option value="basic">Basic Plan (Attendance, Leave)</option>
                    <option value="subscription">Subscription Plan (Attendance, Leave, Payroll-Pending)</option>
                    <option value="premium">Premium Plan (All Modules Active)</option>
                  </select>
                </div>
              </div>
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-800">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <button 
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Creating Tenant...' : 'Create Tenant'}
              </button>
            </form>
  );
}

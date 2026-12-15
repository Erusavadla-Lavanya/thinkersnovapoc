import { Shield, Users, Layers, Terminal, ToggleLeft, ToggleRight, Mail, Plus, RefreshCw, Edit, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

export default function TenantsTable(props: any) {
  const { loadingTenants, tenants, handleToggleTenant, handleToggleModuleStatus } : any = props;
  return (
    <>
          {loadingTenants ? (
            <p className="text-slate-500">Loading tenants...</p>
          ) : (
            <div className="hrms-card rounded-[14px] overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[var(--border)]">
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Company Name</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Domain</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Email</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Modules</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Approval Status</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Status</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenants.map((t: any) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-4 font-medium text-slate-900">{t.name}</td>
                      <td className="p-4 font-mono text-sm text-slate-600">{t.domain}</td>
                      <td className="p-4 text-sm text-slate-600">{t.email || 'N/A'}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {t.tenantModules && t.tenantModules.length > 0 ? (
                            t.tenantModules.map((tm: any) => (
                              <button 
                                key={tm.id}
                                onClick={() => tm.module?.id && handleToggleModuleStatus(t.id, tm.module.id)}
                                className={`text-xs px-2.5 py-0.5 rounded-full border capitalize font-semibold cursor-pointer transition select-none flex items-center gap-1 ${
                                  tm.status === 'active' 
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' 
                                    : 'bg-amber-50 text-amber-900 border-amber-250 hover:bg-amber-100'
                                }`}
                                title="Click to toggle subscription status (Active / Pending)"
                              >
                                {tm.module?.name || 'Module'} {tm.status === 'pending' && <span className="text-[10px] opacity-75 font-normal">(Pending)</span>}
                              </button>
                            ))
                          ) : (
                            (t.subscribedModules || '').split(',').filter(Boolean).map((mod: string) => (
                              <span key={mod} className="bg-slate-100 text-slate-700 text-xs px-2.5 py-0.5 rounded-full border capitalize">
                                {mod}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                          {t.status === 'pending' ? 'Awaiting Approval' : 'Approved'}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${t.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {t.isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="p-4">
                        <button 
                          onClick={() => handleToggleTenant(t.id, t.isActive)}
                          className={`flex items-center gap-1 text-sm font-semibold p-1.5 rounded transition ${t.isActive ? 'text-rose-600 hover:bg-rose-50' : 'text-emerald-600 hover:bg-emerald-50'}`}
                        >
                          {t.isActive ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                          {t.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
    </>
  );
}

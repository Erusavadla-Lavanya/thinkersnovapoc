import { useNavigate } from 'react-router-dom';
import { Building2, Users, UserCheck, Hourglass, RefreshCw, ArrowRight, Building } from 'lucide-react';
import { Banner, HeroBanner, Panel, Pill, StatCard, StatusPill, tableCls } from '../../components/ui';
import { usePlatformOverview } from './hooks/usePlatformOverview';
import { BarList, ColumnChart } from './OverviewCharts';

const MODULE_LABELS: Record<string, string> = { attendance: 'Attendance', leave: 'Leave', payroll: 'Payroll' };
const PLAN_LABELS: Record<string, string> = { basic: 'Basic', standard: 'Standard', premium: 'Premium' };
const ROLE_LABELS: Record<string, string> = { super_admin: 'Super Admin', tenant_admin: 'Company Admin', employee: 'Employee' };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

export default function PlatformOverview() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = usePlatformOverview();
  const t = data?.totals;

  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow="Super Admin"
        title="Platform Overview"
        subtitle="Companies, users, module usage and recent activity across the platform."
        actions={
          <>
            <button onClick={() => navigate('/admin/tenants')} className="hrms-btn-hero-solid">
              <Building2 size={17} />
              Manage Tenants
            </button>
            <button onClick={reload} className="hrms-btn-hero !px-3" title="Refresh" aria-label="Refresh">
              <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            </button>
          </>
        }
      />

      {error && <Banner kind="error">{error}</Banner>}
      {loading && !data && <div className="hrms-card p-8 text-center text-[13px] text-slate-500">Loading platform overview…</div>}

      {data && t && (
        <>
          {/* Platform totals */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Building} tone="blue" value={t.companies} label="Total companies"
              badge={`${t.activeCompanies} active · ${t.suspendedCompanies} suspended`} />
            <StatCard icon={Users} tone="green" value={t.employees} label="Employees across all companies" badge="All tenants" />
            <StatCard icon={UserCheck} tone="purple" value={t.users} label="User accounts"
              badge={`${t.usersByRole.tenant_admin || 0} admins · ${t.usersByRole.employee || 0} employees`} />
            <button type="button" onClick={() => navigate('/admin/tenants')} className="text-left" aria-label="Review pending approvals">
              <StatCard icon={Hourglass} tone={t.pendingApprovals > 0 ? 'amber' : 'slate'} value={t.pendingApprovals}
                label="Pending self-registrations" badge={<span className="inline-flex items-center gap-1">Review <ArrowRight size={11} /></span>} />
            </button>
          </div>

          {t.pendingApprovals > 0 && (
            <Panel title={`Waiting for approval (${t.pendingApprovals})`}
              actions={<button onClick={() => navigate('/admin/tenants')} className="text-[12.5px] font-semibold text-primary hover:underline">Approve in Tenants →</button>}>
              <ul className="divide-y divide-slate-100 text-[13px]">
                {data.pendingCompanies.map((c) => (
                  <li key={c.id} className="flex items-center justify-between py-2">
                    <span><strong className="text-slate-900">{c.name}</strong> <span className="text-slate-500">· {c.domain}</span></span>
                    <span className="text-slate-500">registered {formatDate(c.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Companies added per month" className="lg:col-span-1">
              <ColumnChart unit="Companies" data={data.companiesPerMonth.map((m) => ({ key: m.month, label: m.label, value: m.count }))} />
            </Panel>
            <Panel title="Module usage">
              <BarList unit="companies" total={t.companies}
                data={data.moduleUsage.map((m) => ({ key: m.module, label: MODULE_LABELS[m.module] || m.module, value: m.companies }))} />
              <p className="mt-4 text-[11.5px] text-slate-400">Companies with the module switched on. Employees and sign-in are included for everyone.</p>
            </Panel>
            <Panel title="Plans">
              <BarList unit="companies" total={t.companies}
                data={data.plans.map((p) => ({
                  key: p.plan,
                  label: PLAN_LABELS[p.plan] || p.plan,
                  value: p.companies,
                  note: p.estimated > 0 ? `${p.estimated} estimated from active modules (plan not recorded)` : undefined,
                }))} />
            </Panel>
          </div>

          {/* Recent activity */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Latest companies" bodyClassName="pt-3"
              actions={<button onClick={() => navigate('/admin/tenants')} className="text-[12.5px] font-semibold text-primary hover:underline">View all →</button>}>
              <table className={tableCls.table}>
                <thead><tr className={tableCls.headRow}>
                  <th className={tableCls.th}>Company</th><th className={tableCls.th}>Status</th>
                  <th className={tableCls.th}>Employees</th><th className={tableCls.th}>Registered</th>
                </tr></thead>
                <tbody className={tableCls.body}>
                  {data.recentCompanies.map((c) => (
                    <tr key={c.id} className={tableCls.row}>
                      <td className={tableCls.td}><div className="font-semibold text-slate-900">{c.name}</div><div className="text-[12px] text-slate-500">{c.domain}</div></td>
                      <td className={tableCls.td}><StatusPill status={c.state} /></td>
                      <td className={tableCls.td}>{c.employees}</td>
                      <td className={tableCls.td}>{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                  {data.recentCompanies.length === 0 && <tr><td colSpan={4} className={tableCls.empty}>No companies yet.</td></tr>}
                </tbody>
              </table>
            </Panel>
            <Panel title="Latest sign-ups" bodyClassName="pt-3">
              <table className={tableCls.table}>
                <thead><tr className={tableCls.headRow}>
                  <th className={tableCls.th}>User</th><th className={tableCls.th}>Role</th><th className={tableCls.th}>Joined</th>
                </tr></thead>
                <tbody className={tableCls.body}>
                  {data.recentSignups.map((u) => (
                    <tr key={u.email} className={tableCls.row}>
                      <td className={tableCls.td}><div className="font-semibold text-slate-900">{u.email}</div><div className="text-[12px] text-slate-500">{u.company || 'Platform'}</div></td>
                      <td className={tableCls.td}><Pill tone={u.role === 'employee' ? 'slate' : u.role === 'tenant_admin' ? 'blue' : 'purple'}>{ROLE_LABELS[u.role] || u.role}</Pill></td>
                      <td className={tableCls.td}>{formatDate(u.createdAt)}<div className="text-[12px] text-slate-400">{u.lastLoginAt ? `last sign-in ${formatDate(u.lastLoginAt)}` : 'not signed in yet'}</div></td>
                    </tr>
                  ))}
                  {data.recentSignups.length === 0 && <tr><td colSpan={3} className={tableCls.empty}>No users yet.</td></tr>}
                </tbody>
              </table>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

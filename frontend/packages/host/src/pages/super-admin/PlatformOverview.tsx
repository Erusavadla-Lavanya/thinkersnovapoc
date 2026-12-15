import { useNavigate } from 'react-router-dom';
import {
  Building, Building2, Users, UserCheck, Hourglass, Plus, Blocks, Clock, DollarSign, ArrowRight,
} from 'lucide-react';
import { Banner, Panel, Pill, StatCard, StatusPill } from '../../components/ui';
import { usePlatformOverview } from './hooks/usePlatformOverview';
import { ColumnChart } from './OverviewCharts';
import { MiniBarRow, QuickActionGrid, timeAgo, type QuickAction } from './OverviewWidgets';

const MODULE_LABELS: Record<string, string> = { attendance: 'Attendance', leave: 'Leave', payroll: 'Payroll' };
const PLAN_LABELS: Record<string, string> = { basic: 'Basic', standard: 'Standard', premium: 'Premium' };
const ROLE_LABELS: Record<string, string> = { super_admin: 'Super Admin', tenant_admin: 'Company Admin', employee: 'Employee' };
const ROLE_TONES: Record<string, 'purple' | 'blue' | 'green'> = { super_admin: 'purple', tenant_admin: 'blue', employee: 'green' };

const QUICK_ACTIONS: QuickAction[] = [
  { label: 'Register Tenant', icon: Plus, tone: 'bg-blue-50 text-blue-600', path: '/admin/tenants', state: { openRegister: true } },
  { label: 'Manage Tenants', icon: Building2, tone: 'bg-violet-50 text-violet-600', path: '/admin/tenants' },
  { label: 'Global Modules', icon: Blocks, tone: 'bg-emerald-50 text-emerald-600', path: '/admin/modules' },
  { label: 'Employees', icon: Users, tone: 'bg-amber-50 text-amber-600', path: '/admin/employees' },
  { label: 'Attendance', icon: Clock, tone: 'bg-teal-50 text-teal-600', path: '/admin/attendance' },
  { label: 'Payroll', icon: DollarSign, tone: 'bg-pink-50 text-pink-600', path: '/admin/payroll' },
];

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function PlatformOverview() {
  const navigate = useNavigate();
  const { data, loading, error, online, reload } = usePlatformOverview();
  const t = data?.totals;
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const newSignups = data ? data.recentSignups.filter((u) => Date.now() - new Date(u.createdAt).getTime() < 7 * 86_400_000).length : 0;

  return (
    <div className="space-y-6">
      {/* Hero (design: "Today's Attendance" banner) */}
      <div className="hrms-hero relative overflow-hidden rounded-[14px] px-6 py-5 text-white">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${online === false ? 'text-amber-300' : 'text-emerald-300'}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${online === false ? 'bg-amber-400' : online ? 'bg-emerald-400' : 'bg-white/50'}`} />
              {online === false ? 'Database unreachable' : online ? 'Platform online' : 'Checking status…'}
            </div>
            <h2 className="mt-1 text-[19px] font-bold">Platform Overview — {today}</h2>
            <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
              {[
                ['Active companies', t?.activeCompanies],
                ['Employees', t?.employees],
                ['Pending approvals', t?.pendingApprovals],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">{label}</div>
                  <div className="font-mono text-[15px] font-bold">{value ?? '--'}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={reload} className="hrms-btn-hero" disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
            <button onClick={() => navigate('/admin/tenants', { state: { openRegister: true } })} className="hrms-btn-hero-solid">
              <Plus size={16} /> Register Tenant
            </button>
          </div>
        </div>
      </div>

      {error && <Banner kind="error">{error}</Banner>}
      {loading && !data && <div className="hrms-card p-8 text-center text-[13px] text-slate-500">Loading platform overview…</div>}

      {data && t && (
        <>
          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Building} tone="blue" value={`${t.companies} ${t.companies === 1 ? 'company' : 'companies'}`} label="Total Companies"
              badge={`${t.activeCompanies} active`} />
            <StatCard icon={Users} tone="green" value={plural(t.employees, 'employee')} label="Across all companies" badge="All tenants" />
            <StatCard icon={UserCheck} tone="purple" value={plural(t.users, 'user')} label="User Accounts"
              badge={`${t.usersByRole.tenant_admin || 0} admins`} />
            <button type="button" onClick={() => navigate('/admin/tenants')} className="text-left" aria-label="Review pending approvals">
              <StatCard icon={Hourglass} tone="amber" value={`${t.pendingApprovals} pending`} label="Self-registrations to approve"
                badge={t.pendingApprovals > 0 ? `${t.pendingApprovals} new` : 'All clear'} badgeTone={t.pendingApprovals > 0 ? 'amber' : 'green'} />
            </button>
          </div>

          {t.pendingApprovals > 0 && (
            <Panel title={`Waiting for approval (${t.pendingApprovals})`}
              actions={<button onClick={() => navigate('/admin/tenants')} className="text-[12.5px] font-semibold text-primary hover:opacity-80">Approve →</button>}>
              <div className="divide-y divide-slate-100 text-[13px]">
                {data.pendingCompanies.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2">
                    <span><strong className="text-slate-900">{c.name}</strong> <span className="text-slate-500">· {c.domain}</span></span>
                    <span className="text-slate-500">registered {timeAgo(c.createdAt)}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            {/* Left column: quick actions + growth chart */}
            <div className="space-y-5">
              <Panel title="Quick Actions">
                <QuickActionGrid actions={QUICK_ACTIONS} />
              </Panel>
              <Panel title="Companies added per month">
                <ColumnChart unit="Companies" data={data.companiesPerMonth.map((m) => ({ key: m.month, label: m.label, value: m.count }))} />
              </Panel>
            </div>

            {/* Right column: subscriptions (design: "Leave Balance") + latest companies (design: "Recent Payslips") */}
            <div className="space-y-5">
              <Panel title="Subscriptions"
                actions={<button onClick={() => navigate('/admin/modules')} className="text-[12.5px] font-semibold text-primary hover:opacity-80">Modules →</button>}>
                <div className="space-y-5">
                  <MiniBarRow title="Module usage" unit="companies" total={t.companies}
                    items={data.moduleUsage.map((m) => ({ key: m.module, label: MODULE_LABELS[m.module] || m.module, value: m.companies }))} />
                  <MiniBarRow title="Plans" unit="companies" total={t.companies}
                    items={data.plans.map((p) => ({ key: p.plan, label: PLAN_LABELS[p.plan] || p.plan, value: p.companies }))} />
                  {data.plans.some((p) => p.estimated > 0) && (
                    <p className="text-[11px] text-slate-400">
                      {data.plans.reduce((n, p) => n + p.estimated, 0)} plan(s) estimated from active modules: companies created by a super admin do not store their plan.
                    </p>
                  )}
                </div>
              </Panel>

              <Panel title="Latest Companies" bodyClassName="px-5 pb-2"
                actions={<button onClick={() => navigate('/admin/tenants')} className="text-[12.5px] font-semibold text-primary hover:opacity-80">View all →</button>}>
                <div className="divide-y divide-slate-100">
                  {data.recentCompanies.map((c) => (
                    <div key={c.id} className="flex items-center gap-3 py-3">
                      <span className="hrms-icon-tile !h-8 !w-8 bg-blue-50 text-blue-600"><Building size={15} /></span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold text-slate-900">{c.name}</div>
                        <div className="text-[11.5px] text-slate-400">{c.domain} · {shortDate(c.createdAt)}</div>
                      </div>
                      <div className="text-[12.5px] text-slate-600">{plural(c.employees, 'employee')}</div>
                      <StatusPill status={c.state} />
                    </div>
                  ))}
                  {data.recentCompanies.length === 0 && <div className="py-6 text-center text-[13px] text-slate-400">No companies yet.</div>}
                </div>
              </Panel>
            </div>
          </div>

          {/* Recent sign-ups (design: "Company Announcements" cards) */}
          <Panel title="Recent Sign-ups" actions={<Pill tone={newSignups ? 'rose' : 'slate'}>{newSignups} new this week</Pill>}>
            <div className="grid gap-3 md:grid-cols-3">
              {data.recentSignups.slice(0, 3).map((u, i) => (
                <div key={u.email} className={`rounded-[10px] border p-4 ${i < 2 ? 'border-blue-100 bg-blue-50/40' : 'border-[var(--border)] bg-white'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 truncate text-[13.5px] font-semibold text-slate-900">{u.email}</div>
                    <Pill tone={ROLE_TONES[u.role] || 'slate'}>{ROLE_LABELS[u.role] || u.role}</Pill>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-slate-500">
                    {u.company || 'Platform'} · {u.lastLoginAt ? `last sign-in ${timeAgo(u.lastLoginAt)}` : 'not signed in yet'}
                  </p>
                  <div className="mt-2 text-[11px] text-slate-400">Joined {timeAgo(u.createdAt)}</div>
                </div>
              ))}
              {data.recentSignups.length === 0 && <div className="py-6 text-center text-[13px] text-slate-400 md:col-span-3">No users yet.</div>}
            </div>
            {data.recentSignups.length > 3 && (
              <button onClick={() => navigate('/admin/employees')} className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-semibold text-primary hover:opacity-80">
                View directory <ArrowRight size={13} />
              </button>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

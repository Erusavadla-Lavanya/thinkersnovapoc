import { companiesPerMonth, companyPlan, companyState, PlatformOverviewService } from './platform-overview.service';

const company = (over: Partial<any> = {}): any => ({
  id: 'c1', name: 'Acme', domain: 'acme.com', status: 'active', isActive: true,
  createdAt: new Date('2026-12-10T00:00:00Z'), subscribedModules: 'attendance,leave',
  themeSettings: '{}', _count: { employees: 2 }, tenantModules: [], ...over,
});
const tm = (name: string, status = 'active') => ({ status, module: { name } });

describe('platform overview rules', () => {
  it('classifies companies as active, pending or suspended', () => {
    expect(companyState({ status: 'active', isActive: true })).toBe('active');
    expect(companyState({ status: 'pending', isActive: false })).toBe('pending');
    expect(companyState({ status: 'active', isActive: false })).toBe('suspended');
  });

  it('uses the stored plan, else estimates it from modules', () => {
    expect(companyPlan(company({ themeSettings: '{"plan":"basic"}' }))).toEqual({ plan: 'basic', estimated: false });
    expect(companyPlan(company({ themeSettings: '{"plan":"subscription"}' }))).toEqual({ plan: 'standard', estimated: false });
    expect(companyPlan(company({ tenantModules: [tm('payroll')] }))).toEqual({ plan: 'premium', estimated: true });
    expect(companyPlan(company({ subscribedModules: 'attendance,leave,payroll', tenantModules: [tm('payroll', 'pending')] })))
      .toEqual({ plan: 'standard', estimated: true });
    expect(companyPlan(company({ themeSettings: 'not json' }))).toEqual({ plan: 'basic', estimated: true });
  });

  it('counts companies per month for the last 6 months, oldest first', () => {
    const now = new Date('2026-12-15T00:00:00Z');
    const res = companiesPerMonth([new Date('2026-12-01T00:00:00Z'), new Date('2026-12-14T00:00:00Z'), new Date('2026-10-05T00:00:00Z'), new Date('2025-01-01T00:00:00Z')], 6, now);
    expect(res.map((b) => b.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
    expect(res.map((b) => b.count)).toEqual([0, 0, 0, 1, 0, 2]);
    expect(res[5].label).toBe('Dec 2026');
  });

  it('builds totals, module usage, plans and pending list', async () => {
    const prisma: any = {
      company: { findMany: jest.fn().mockResolvedValue([
        company({ id: 'a', tenantModules: [tm('attendance'), tm('leave'), tm('payroll')] }),
        company({ id: 'b', status: 'pending', isActive: false, themeSettings: '{"plan":"basic"}', tenantModules: [tm('attendance')] }),
        company({ id: 'c', isActive: false, tenantModules: [tm('leave')] }),
      ]) },
      employee: { count: jest.fn().mockResolvedValue(7) },
      auth: {
        groupBy: jest.fn().mockResolvedValue([{ role: 'tenant_admin', _count: { _all: 3 } }, { role: 'employee', _count: { _all: 7 } }]),
        findMany: jest.fn().mockResolvedValue([{ email: 'x@a.com', role: 'employee', createdAt: new Date(), lastLoginAt: null, company: { name: 'Acme' } }]),
      },
    };
    const o = await new PlatformOverviewService(prisma).getOverview();
    expect(o.totals).toMatchObject({ companies: 3, activeCompanies: 1, pendingApprovals: 1, suspendedCompanies: 1, employees: 7, users: 10 });
    expect(o.pendingCompanies.map((c) => c.id)).toEqual(['b']);
    expect(o.moduleUsage).toEqual([{ module: 'attendance', companies: 2 }, { module: 'leave', companies: 2 }, { module: 'payroll', companies: 1 }]);
    expect(o.plans.find((p) => p.plan === 'premium')).toEqual({ plan: 'premium', companies: 1, estimated: 1 });
    expect(o.recentSignups[0]).toMatchObject({ company: 'Acme', role: 'employee' });
  });
});

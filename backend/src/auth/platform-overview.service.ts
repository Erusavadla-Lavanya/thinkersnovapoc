import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** Modules a company pays for (auth and employees are always on). */
export const PAID_MODULES = ['attendance', 'leave', 'payroll'] as const;
export const PLANS = ['basic', 'standard', 'premium'] as const;
export type Plan = (typeof PLANS)[number];

interface CompanyRow {
  id: string;
  name: string;
  domain: string;
  status: string;
  isActive: boolean;
  createdAt: Date;
  subscribedModules: string;
  themeSettings: string;
  _count: { employees: number };
  tenantModules: { status: string; module: { name: string } }[];
}

/** 'pending' = waiting for approval, 'suspended' = switched off, otherwise 'active'. */
export function companyState(c: Pick<CompanyRow, 'status' | 'isActive'>): 'active' | 'pending' | 'suspended' {
  if (c.status === 'pending') return 'pending';
  return c.isActive ? 'active' : 'suspended';
}

/**
 * The plan chosen at registration. Self-registrations store it in themeSettings.plan.
 * Companies created by a super admin do not store it, so it is estimated from their modules.
 */
export function companyPlan(c: CompanyRow): { plan: Plan; estimated: boolean } {
  try {
    const stored = String(JSON.parse(c.themeSettings || '{}')?.plan || '').toLowerCase();
    if (stored === 'basic' || stored === 'premium') return { plan: stored, estimated: false };
    if (stored === 'standard' || stored === 'subscription') return { plan: 'standard', estimated: false };
  } catch {
    // invalid JSON: fall through to the estimate
  }
  const payrollActive = c.tenantModules.some((tm) => tm.module.name.toLowerCase() === 'payroll' && tm.status === 'active');
  if (payrollActive) return { plan: 'premium', estimated: true };
  const subscribed = c.subscribedModules.toLowerCase().split(',').map((m) => m.trim());
  return { plan: subscribed.includes('payroll') ? 'standard' : 'basic', estimated: true };
}

/** Last `months` calendar months (UTC), oldest first, with the number of companies created in each. */
export function companiesPerMonth(dates: Date[], months = 6, now = new Date()) {
  const buckets: { month: string; label: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    buckets.push({
      month: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
      count: 0,
    });
  }
  for (const date of dates) {
    const bucket = buckets.find((b) => b.month === date.toISOString().slice(0, 7));
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

@Injectable()
export class PlatformOverviewService {
  constructor(private readonly prisma: PrismaService) {}

  /** Read-only platform totals for the super admin dashboard (no tenant filter: super admin has no tenant). */
  async getOverview() {
    const [companies, employeeCount, roleGroups, recentSignups] = await Promise.all([
      this.prisma.company.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, name: true, domain: true, status: true, isActive: true, createdAt: true,
          subscribedModules: true, themeSettings: true,
          _count: { select: { employees: true } },
          tenantModules: { select: { status: true, module: { select: { name: true } } } },
        },
      }) as Promise<CompanyRow[]>,
      this.prisma.employee.count(),
      this.prisma.auth.groupBy({ by: ['role'], _count: { _all: true } }) as Promise<{ role: string; _count: { _all: number } }[]>,
      this.prisma.auth.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { email: true, role: true, createdAt: true, lastLoginAt: true, company: { select: { name: true } } },
      }),
    ]);

    const states = companies.map(companyState);
    const plans = companies.map(companyPlan);
    const usersByRole: Record<string, number> = {};
    for (const g of roleGroups) usersByRole[g.role] = g._count._all;

    return {
      totals: {
        companies: companies.length,
        activeCompanies: states.filter((s) => s === 'active').length,
        suspendedCompanies: states.filter((s) => s === 'suspended').length,
        pendingApprovals: states.filter((s) => s === 'pending').length,
        employees: employeeCount,
        users: Object.values(usersByRole).reduce((a, b) => a + b, 0),
        usersByRole,
      },
      pendingCompanies: companies
        .filter((c) => companyState(c) === 'pending')
        .map((c) => ({ id: c.id, name: c.name, domain: c.domain, createdAt: c.createdAt })),
      moduleUsage: PAID_MODULES.map((module) => ({
        module,
        companies: companies.filter((c) =>
          c.tenantModules.some((tm) => tm.module.name.toLowerCase() === module && tm.status === 'active'),
        ).length,
      })),
      plans: PLANS.map((plan) => ({
        plan,
        companies: plans.filter((p) => p.plan === plan).length,
        estimated: plans.filter((p) => p.plan === plan && p.estimated).length,
      })),
      companiesPerMonth: companiesPerMonth(companies.map((c) => c.createdAt)),
      recentCompanies: companies.slice(0, 5).map((c) => ({
        id: c.id, name: c.name, domain: c.domain, state: companyState(c), employees: c._count.employees, createdAt: c.createdAt,
      })),
      recentSignups: recentSignups.map((a: any) => ({
        email: a.email, role: a.role, company: a.company?.name || null, createdAt: a.createdAt, lastLoginAt: a.lastLoginAt,
      })),
    };
  }
}

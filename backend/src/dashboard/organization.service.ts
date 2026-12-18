import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// Only these Employee columns leave this service: salary is never part of it.
const PERSON = { id: true, employeeCode: true, firstName: true, lastName: true, designation: true, department: true, company: { select: { name: true } } } as const;

interface PayrollGroup {
  period: Date;
  status: string;
  _sum: { grossAmount: number | null; netAmount: number | null };
  _count: { _all: number };
}

/** One row per calendar month, newest first. A month is paid when every payslip in it is paid. */
export function payrollMonths(groups: PayrollGroup[], limit = 3) {
  const months = new Map<string, { id: string; period: Date; grossAmount: number; netAmount: number; payslips: number; paid: number }>();
  for (const group of groups) {
    const id = group.period.toISOString().slice(0, 7);
    const month = months.get(id) || { id, period: group.period, grossAmount: 0, netAmount: 0, payslips: 0, paid: 0 };
    month.grossAmount += group._sum.grossAmount || 0;
    month.netAmount += group._sum.netAmount || 0;
    month.payslips += group._count._all;
    if (group.status === 'paid') month.paid += group._count._all;
    months.set(id, month);
  }
  return [...months.values()]
    .sort((a, b) => b.id.localeCompare(a.id))
    .slice(0, limit)
    .map(({ paid, ...month }) => ({ ...month, status: paid === month.payslips ? 'paid' : 'draft' }));
}

/**
 * Dashboard and menu pages for admins. Every query is limited to the admin's company by the Prisma tenant filter;
 * a super admin has no company and therefore gets all companies.
 */
@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(user: { role: string; tenantId?: string | null }) {
    const platform = user.role === 'super_admin';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const leaveDay = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())); // leave dates are stored as UTC days

    const [company, companies, employees, present, onLeave, pending, requests, payroll, profiles, announcements] = await Promise.all([
      platform ? null : this.prisma.company.findUnique({ where: { id: user.tenantId }, select: { name: true } }),
      platform ? this.prisma.company.count({ where: { isActive: true, status: 'active' } }) : null,
      this.prisma.employee.count(),
      this.prisma.attendance.findMany({ where: { checkIn: { gte: today }, status: { notIn: ['absent', 'leave'] } }, select: { employeeId: true }, distinct: ['employeeId'] }),
      this.prisma.leave.findMany({
        where: { status: 'approved', startDate: { lte: leaveDay }, endDate: { gte: leaveDay } }, select: { employeeId: true }, distinct: ['employeeId'],
      }),
      this.prisma.leave.count({ where: { status: 'pending' } }),
      this.prisma.leave.findMany({
        where: { status: 'pending' }, orderBy: { createdAt: 'desc' }, take: 4,
        select: { id: true, employeeId: true, type: true, startDate: true, endDate: true, createdAt: true },
      }),
      this.prisma.payroll.groupBy({ by: ['period', 'status'], _sum: { grossAmount: true, netAmount: true }, _count: { _all: true }, orderBy: { period: 'desc' }, take: 100 }),
      this.prisma.userProfile.findMany({ select: { assets: true } }),
      // An announcement to all companies is stored once per company but shown once.
      this.prisma.announcement.findMany({
        orderBy: { createdAt: 'desc' }, take: 10, distinct: ['title', 'text', 'createdAt'], select: { id: true, title: true, text: true, tag: true, createdAt: true },
      }),
    ]);
    const people = await this.prisma.employee.findMany({ where: { id: { in: requests.map((r: { employeeId: string }) => r.employeeId) } }, select: PERSON });
    const presentIds = new Set(present.map((row: { employeeId: string }) => row.employeeId));
    const away = onLeave.filter((row: { employeeId: string }) => !presentIds.has(row.employeeId)).length;

    return {
      name: company?.name ?? 'All Companies',
      companies,
      employees,
      attendance: { present: presentIds.size, onLeave: away, notIn: Math.max(0, employees - presentIds.size - away) },
      leave: {
        pending,
        requests: requests.map(({ employeeId, ...request }: any) => ({ ...request, employee: people.find((p: { id: string }) => p.id === employeeId) ?? null })),
      },
      payroll: payrollMonths(payroll),
      assets: profiles.reduce((sum: number, p: { assets: unknown }) => sum + (Array.isArray(p.assets) ? p.assets.length : 0), 0),
      announcements,
    };
  }

  /** Everyone with their assets, review and manager, for the Assets, Performance and Documents pages. */
  async people() {
    const [employees, profiles, documents] = await Promise.all([
      this.prisma.employee.findMany({ select: { ...PERSON, email: true }, orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }] }),
      this.prisma.userProfile.findMany({
        select: {
          assets: true, performanceScore: true, learningProgress: true,
          auth: { select: { email: true } }, manager: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.employeeDocument.findMany({ select: { auth: { select: { email: true } } } }), // never the file itself
    ]);
    const byEmail = new Map<string, any>(profiles.map((p: any) => [p.auth.email, p]));
    const counts = new Map<string, number>();
    for (const { auth } of documents) counts.set(auth.email, (counts.get(auth.email) ?? 0) + 1);
    return employees.map(({ email, company, ...person }: any) => {
      const profile = byEmail.get(email);
      return {
        ...person,
        companyName: company.name,
        assets: profile?.assets ?? [],
        performanceScore: profile?.performanceScore ?? null,
        learningProgress: profile?.learningProgress ?? null,
        manager: profile?.manager ? `${profile.manager.firstName} ${profile.manager.lastName}`.trim() : null,
        documents: counts.get(email) ?? 0,
      };
    });
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { financialYear, leaveBalance } from '../leave/leave.rules';
import { PrismaService } from '../prisma/prisma.service';

// Only these Employee columns leave this service: salary is never part of the overview.
const PERSON = { id: true, firstName: true, lastName: true, designation: true } as const;
const EMPLOYEE = { ...PERSON, employeeCode: true, email: true, department: true, joinedAt: true } as const;

/** "18:00" -> "06:00 PM" */
export function clockLabel(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  return `${String(hours % 12 || 12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  /** Everything the employee dashboard and menu pages show besides attendance, payslips and documents. */
  async employeeOverview(user: { id: string; email: string; tenantId: string }) {
    const employee = await this.prisma.employee.findUnique({ where: { email: user.email }, select: EMPLOYEE });
    if (!employee) throw new NotFoundException('Employee record not found');

    const period = financialYear();
    const [company, profile, approved, announcements, reports] = await Promise.all([
      this.prisma.company.findUnique({ where: { id: user.tenantId }, select: { name: true, workdayEnd: true, leaveAllowances: true } }),
      this.prisma.userProfile.findUnique({
        where: { authId: user.id },
        select: {
          photo: true, officeLocation: true, assets: true, yearlyLeaveDays: true, performanceScore: true, learningProgress: true,
          manager: { select: PERSON },
        },
      }),
      this.prisma.leave.findMany({
        where: { employeeId: employee.id, status: 'approved', endDate: { gte: period.from } },
        select: { startDate: true, endDate: true, type: true },
      }),
      this.prisma.announcement.findMany({
        orderBy: { createdAt: 'desc' }, take: 10, select: { id: true, title: true, text: true, tag: true, createdAt: true },
      }),
      this.prisma.userProfile.findMany({ where: { managerId: employee.id }, select: { auth: { select: { email: true } } } }),
    ]);

    const balance = leaveBalance(approved, period, company?.leaveAllowances);
    const used = balance.reduce((sum, row) => sum + row.used, 0);
    // HR may set one yearly number for a person; otherwise the allowances per type are added up.
    const total = profile?.yearlyLeaveDays ?? balance.reduce((sum, row) => sum + row.total, 0);
    const directReports = await this.prisma.employee.findMany({
      where: { email: { in: reports.map((r: { auth: { email: string } }) => r.auth.email) } }, select: PERSON, orderBy: { firstName: 'asc' },
    });

    return {
      employee,
      companyName: company?.name ?? '',
      photo: profile?.photo ?? null,
      officeLocation: profile?.officeLocation ?? null,
      expectedOut: clockLabel(company?.workdayEnd || '18:00'),
      leave: { year: period.label, daysLeft: total - used, balance },
      assets: profile?.assets ?? [],
      performance: { score: profile?.performanceScore ?? null, learning: profile?.learningProgress ?? null },
      manager: profile?.manager ?? null,
      directReports,
      announcements,
    };
  }
}

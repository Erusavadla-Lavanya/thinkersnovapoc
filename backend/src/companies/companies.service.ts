import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../prisma/tenant.context';

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantContext: TenantContext,
  ) {}

  private getActiveTenantId(): string {
    const tenantId = this.tenantContext.getTenantId();
    if (!tenantId) {
      throw new BadRequestException('No active tenant context found');
    }
    return tenantId;
  }

  async getTheme(domain?: string) {
    let company;
    if (domain) {
      // Find company bypassing isolation Context since domain queries happen pre-auth
      company = await this.prisma.company.findUnique({
        where: { domain },
      });
    } else {
      const tenantId = this.tenantContext.getTenantId();
      if (tenantId) {
        company = await this.prisma.company.findUnique({
          where: { id: tenantId },
        });
      }
    }

    const defaultTheme = {
      primary: '#3b82f6',
      secondary: '#1e3a8a',
      fontFamily: 'Inter, sans-serif',
      logoUrl: '',
    };

    if (!company || !company.themeSettings) {
      return defaultTheme;
    }

    try {
      return JSON.parse(company.themeSettings);
    } catch {
      return defaultTheme;
    }
  }

  async updateTheme(primary: string, secondary: string, fontFamily: string, logoUrl: string) {
    const tenantId = this.getActiveTenantId();
    const existing = await this.prisma.company.findUnique({
      where: { id: tenantId },
      select: { themeSettings: true },
    });
    let plan = 'premium';
    if (existing?.themeSettings) {
      try {
        const parsed = JSON.parse(existing.themeSettings);
        if (parsed.plan) plan = parsed.plan;
      } catch (e) {}
    }
    const updatedTheme = JSON.stringify({ primary, secondary, fontFamily, logoUrl, plan });

    const company = await this.prisma.company.update({
      where: { id: tenantId },
      data: { themeSettings: updatedTheme },
    });

    return JSON.parse(company.themeSettings);
  }

  async getSettings() {
    const tenantId = this.getActiveTenantId();
    const company = await this.prisma.company.findUnique({
      where: { id: tenantId },
      include: {
        tenantModules: {
          include: {
            module: true
          }
        }
      }
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }
    return company;
  }

  async updateSettings(name: string) {
    const tenantId = this.getActiveTenantId();
    return this.prisma.company.update({
      where: { id: tenantId },
      data: { name },
    });
  }

  async updateModules(subscribedModules: string) {
    const tenantId = this.getActiveTenantId();
    return this.prisma.company.update({
      where: { id: tenantId },
      data: { subscribedModules },
    });
  }

  async getKpis() {
    const tenantId = this.getActiveTenantId();
    
    const employeeCount = await this.prisma.employee.count({
      where: { tenantId }
    });

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const attendanceCount = await this.prisma.attendance.count({
      where: {
        tenantId,
        checkIn: {
          gte: todayStart
        }
      }
    });

    const payrolls = await this.prisma.payroll.findMany({
      where: { tenantId }
    });
    const totalPayroll = payrolls.reduce((acc: number, curr: any) => acc + curr.netAmount, 0);

    const company = await this.prisma.company.findUnique({
      where: { id: tenantId },
    });

    return {
      employeeCount,
      activeTodayCount: attendanceCount,
      totalPayrollBudget: totalPayroll,
      subscribedModules: company?.subscribedModules || '',
    };
  }

  async upgradePlan(plan: string) {
    if (!['basic', 'standard', 'premium'].includes(plan)) {
      throw new BadRequestException('plan must be one of: basic, standard, premium');
    }
    const tenantId = this.getActiveTenantId();

    const company = await this.prisma.company.findUnique({
      where: { id: tenantId },
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    let parsedTheme = {
      primary: '#3b82f6',
      secondary: '#1e3a8a',
      fontFamily: 'Inter, sans-serif',
      logoUrl: '',
    };
    if (company.themeSettings) {
      try {
        parsedTheme = JSON.parse(company.themeSettings);
      } catch (e) {}
    }

    const updatedTheme = JSON.stringify({ ...parsedTheme, plan });

    let subscribedList = 'attendance,leave';
    if (plan === 'premium') {
      subscribedList = 'attendance,payroll,leave';
    } else if (plan === 'standard') {
      subscribedList = 'attendance,leave,payroll';
    }

    const updatedCompany = await this.prisma.company.update({
      where: { id: tenantId },
      data: {
        subscribedModules: subscribedList,
        themeSettings: updatedTheme,
      },
    });

    const planModules: Record<string, string[]> = {
      basic: ['attendance', 'leave'],
      standard: ['attendance', 'leave', 'payroll'],
      premium: ['attendance', 'leave', 'payroll'],
    };
    const existing = await this.prisma.tenantModule.findMany({ where: { tenantId } });
    const allModules = await this.prisma.module.findMany();
    for (const mod of allModules) {
      const mName = mod.name.toLowerCase();
      const current = existing.find((tm: any) => tm.moduleId === mod.id);
      let status: string;
      if (mName === 'auth' || mName === 'employees') {
        status = 'active';
      } else if (!planModules[plan].includes(mName)) {
        status = 'pending'; // downgrade: switch off immediately
      } else {
        // Upgrades keep already-active modules; newly added ones wait for super_admin
        // approval (PATCH /auth/tenants/:tenantId/modules/:moduleId/toggle-status).
        status = current?.status === 'active' ? 'active' : 'pending';
      }

      await this.prisma.tenantModule.upsert({
        where: { tenantId_moduleId: { tenantId, moduleId: mod.id } },
        create: { tenantId, moduleId: mod.id, status },
        update: { status },
      });
    }

    await this.prisma.systemLog.create({
      data: {
        action: 'TENANT_PLAN_CHANGE_REQUEST',
        details: `Tenant ${tenantId} requested plan "${plan}"; new modules await super_admin approval.`,
        tenantId,
      },
    });

    return updatedCompany;
  }
}


import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { generateTemporaryPassword } from './password.util';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from './redis.service';
import { CognitoService } from './cognito.service';
import { RegisterTenantDto } from './dto/auth.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class TenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly cognitoService: CognitoService,
    private readonly mailService: MailService,
  ) {}

  // Super Admin registers tenant
  async registerTenant(dto: RegisterTenantDto) {
    const cleanAdminEmail = dto.adminEmail.toLowerCase().trim();
    const existing = await this.prisma.company.findUnique({
      where: { domain: dto.domain },
    });
    if (existing) {
      throw new BadRequestException('Domain is already registered');
    }

    const existingAuth = await this.prisma.auth.findUnique({
      where: { email: cleanAdminEmail },
    });
    if (existingAuth) {
      throw new BadRequestException('Admin email is already registered');
    }

    const tempPassword = dto.password || generateTemporaryPassword();

    const allModules = await this.prisma.module.findMany();
    const plan = dto.subscriptionPlan || 'premium';

    let subscribedList = 'attendance,payroll,leave';
    if (plan === 'basic') {
      subscribedList = 'attendance,leave';
    } else if (plan === 'subscription') {
      subscribedList = 'attendance,leave,payroll';
    } else {
      subscribedList = 'attendance,payroll,leave';
    }

    const company = await this.prisma.company.create({
      data: {
        name: dto.companyName,
        domain: dto.domain,
        email: cleanAdminEmail,
        isActive: true,
        status: 'active',
        subscribedModules: subscribedList,
      },
    });

    for (const mod of allModules) {
      let modStatus = 'pending';
      const mName = mod.name.toLowerCase();

      if (mName === 'auth' || mName === 'employees') {
        modStatus = 'active';
      } else if (plan === 'premium') {
        modStatus = 'active';
      } else if (plan === 'subscription') {
        if (mName === 'attendance' || mName === 'leave') {
          modStatus = 'active';
        } else {
          modStatus = 'pending';
        }
      } else if (plan === 'basic') {
        if (mName === 'attendance' || mName === 'leave') {
          modStatus = 'active';
        } else {
          modStatus = 'pending';
        }
      }

      await this.prisma.tenantModule.create({
        data: {
          tenantId: company.id,
          moduleId: mod.id,
          status: modStatus,
        }
      });
    }

    const cognitoSub = await this.cognitoService.provisionCognitoUser(cleanAdminEmail, tempPassword, 'tenant_admin', company.id);

    const auth = await this.prisma.auth.create({
      data: {
        email: cleanAdminEmail,
        cognitoSub,
        role: 'tenant_admin',
        tenantId: company.id,
      },
    });

    await this.redisService.set(`user:${cleanAdminEmail}`, JSON.stringify({ ...auth, company }));

    await this.prisma.systemLog.create({
      data: {
        action: 'TENANT_REGISTRATION',
        details: `Tenant ${dto.companyName} registered by Super Admin. Admin: ${dto.adminEmail}`,
      },
    });

    // Welcome email with sign-in details and the portal link (skipped quietly if SMTP is not set up).
    await this.mailService.sendTemplate('tenant_invitation', cleanAdminEmail, {
      companyName: company.name,
      email: cleanAdminEmail,
      password: tempPassword,
    });

    return {
      company,
      adminUser: {
        id: auth.id,
        email: auth.email,
      },
      temporaryPassword: tempPassword,
    };
  }

  // Public self-registration (creates pending tenant)
  async selfRegisterTenant(dto: RegisterTenantDto) {
    const cleanAdminEmail = dto.adminEmail.toLowerCase().trim();
    const existing = await this.prisma.company.findUnique({
      where: { domain: dto.domain },
    });
    if (existing) {
      throw new BadRequestException('Domain is already registered');
    }

    const existingAuth = await this.prisma.auth.findUnique({
      where: { email: cleanAdminEmail },
    });
    if (existingAuth) {
      throw new BadRequestException('Admin email is already registered');
    }

    if (!dto.password) {
      throw new BadRequestException('Password is required for self-registration');
    }

    const plan = dto.subscriptionPlan || 'basic';

    let subscribedList = 'attendance,leave';
    if (plan === 'premium') {
      subscribedList = 'attendance,payroll,leave';
    } else if (plan === 'standard' || plan === 'subscription') {
      subscribedList = 'attendance,leave,payroll';
    }

    const themeSettings = JSON.stringify({
      primary: '#3b82f6',
      secondary: '#1e3a8a',
      fontFamily: 'Inter, sans-serif',
      logoUrl: '',
      plan,
    });

    const company = await this.prisma.company.create({
      data: {
        name: dto.companyName,
        domain: dto.domain,
        // Self-registered companies stay blocked until a super_admin approves (activates) them.
        isActive: false,
        status: 'pending',
        subscribedModules: subscribedList,
        themeSettings,
      },
    });

    const allModules = await this.prisma.module.findMany();
    for (const mod of allModules) {
      let modStatus = 'pending';
      const mName = mod.name.toLowerCase();

      if (mName === 'auth' || mName === 'employees') {
        modStatus = 'active';
      } else if (plan === 'premium') {
        modStatus = 'active';
      } else if (plan === 'standard' || plan === 'subscription') {
        if (mName === 'attendance' || mName === 'leave' || mName === 'payroll') {
          modStatus = 'active';
        }
      } else if (plan === 'basic') {
        if (mName === 'attendance' || mName === 'leave') {
          modStatus = 'active';
        }
      }

      await this.prisma.tenantModule.create({
        data: {
          tenantId: company.id,
          moduleId: mod.id,
          status: modStatus,
        }
      });
    }

    const cognitoSub = await this.cognitoService.provisionCognitoUser(cleanAdminEmail, dto.password, 'tenant_admin', company.id);

    const auth = await this.prisma.auth.create({
      data: {
        email: cleanAdminEmail,
        cognitoSub,
        role: 'tenant_admin',
        tenantId: company.id,
      },
    });

    await this.redisService.set(`user:${cleanAdminEmail}`, JSON.stringify({ ...auth, company }));

    await this.prisma.systemLog.create({
      data: {
        action: 'TENANT_SELF_REGISTRATION',
        details: `Tenant ${dto.companyName} self-registered with plan: ${plan}. Pending approval. Admin: ${cleanAdminEmail}`,
      },
    });

    await this.mailService.sendTemplate('tenant_registration_received', cleanAdminEmail, {
      companyName: company.name,
      email: cleanAdminEmail,
    });

    return {
      company,
      status: 'pending_approval',
    };
  }

  // Suspend or Reactivate Tenant
  async toggleTenantActivation(id: string, isActive: boolean) {
    const company = await this.prisma.company.findUnique({
      where: { id },
    });
    if (!company) {
      throw new NotFoundException('Tenant not found');
    }

    const updated = await this.prisma.company.update({
      where: { id },
      // First activation of a self-registered company also approves it.
      data: isActive ? { isActive, status: 'active' } : { isActive },
    });

    if (!isActive) {
      await this.redisService.set(`tenant_invalidated_at:${id}`, Date.now().toString());
    }

    try {
      const tenantAuths = await this.prisma.auth.findMany({
        where: { tenantId: id },
      });
      for (const auth of tenantAuths) {
        await this.redisService.del(`user:${auth.email}`);
      }
    } catch (err) {
      console.error('Failed to invalidate tenant users from Redis cache:', err);
    }

    await this.prisma.systemLog.create({
      data: {
        action: isActive ? 'TENANT_REACTIVATED' : 'TENANT_SUSPENDED',
        details: `Tenant ${company.name} (${id}) status changed to isActive=${isActive}`,
      },
    });

    // A self-registered company is approved the first time it is activated: tell its admins.
    if (isActive && company.status === 'pending') {
      const admins = await this.prisma.auth.findMany({ where: { tenantId: id, role: 'tenant_admin' } });
      for (const admin of admins) {
        await this.mailService.sendTemplate('tenant_approved', admin.email, {
          companyName: company.name,
          email: admin.email,
        });
      }
    }

    return updated;
  }

  async getTenants() {
    return this.prisma.company.findMany({
      include: {
        _count: {
          select: { employees: true }
        },
        tenantModules: {
          include: {
            module: true
          }
        }
      }
    });
  }

  async toggleModuleStatus(tenantId: string, moduleId: string) {
    const tm = await this.prisma.tenantModule.findUnique({
      where: { tenantId_moduleId: { tenantId, moduleId } },
    });
    if (!tm) {
      throw new NotFoundException('Tenant module subscription not found');
    }
    const newStatus = tm.status === 'active' ? 'pending' : 'active';
    const updated = await this.prisma.tenantModule.update({
      where: { id: tm.id },
      data: { status: newStatus },
    });

    await this.prisma.systemLog.create({
      data: {
        action: 'TENANT_MODULE_STATUS_TOGGLE',
        details: `Module subscription for tenant ${tenantId} set to status=${newStatus}`,
      },
    });

    return updated;
  }

  async getSystemLogs() {
    return this.prisma.systemLog.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  async getEmailTemplates() {
    return this.prisma.emailTemplate.findMany();
  }

  async updateEmailTemplate(id: string, subject: string, body: string) {
    return this.prisma.emailTemplate.update({
      where: { id },
      data: { subject, body }
    });
  }
}

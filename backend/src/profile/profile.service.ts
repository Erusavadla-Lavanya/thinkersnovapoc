import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { companyPlan } from '../auth/platform-overview.service';
import { decryptText, encryptText, encryptionEnabled } from '../common/crypto.util';
import { financialYear, leaveBalance } from '../leave/leave.rules';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateEmployeeProfileDto, UpdateMyProfileDto } from './dto/profile.dto';
import { attendancePercent, attendedDays, maskAadhaar, maskPan, nextHoliday, profileCompletion, weekdaysSoFar } from './profile.rules';

const JSON_FIELDS = ['currentAddress', 'permanentAddress', 'primaryContact', 'secondaryContact'];
const EMPLOYEE_FIELDS = ['department', 'designation', 'joinedAt'];
const EMPLOYMENT_FIELDS = [
  ...EMPLOYEE_FIELDS, 'employmentType', 'workMode', 'officeLocation', 'businessUnit', 'grade', 'team', 'costCenter', 'managerId',
];
const DATE_FIELDS = ['dateOfBirth', 'joinedAt'];
// Only these Employee columns leave this service: salary is never part of a profile.
const PERSON = { id: true, firstName: true, lastName: true, designation: true } as const;
const EMPLOYEE = { ...PERSON, employeeCode: true, email: true, department: true, joinedAt: true } as const;

export interface Viewer {
  id: string;
  email: string;
  role: string;
  tenantId?: string | null;
  permissions: string[];
  signedInAs?: { id: string; email: string };
}

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getMine(user: Viewer) {
    const auth = await this.findAuth({ id: user.id });
    return { ...(await this.build(auth)), permissions: user.permissions, canEditHrFields: false, canSeeIdentity: true };
  }

  async updateMine(user: Viewer, dto: UpdateMyProfileDto) {
    const auth = await this.findAuth({ id: user.id });
    await this.save(auth, dto, await this.displayName(user));
    return this.getMine(user);
  }

  /** For admins. PAN, Aadhaar and personal documents are left out for the platform owner, also in masked form. */
  async getEmployee(employeeId: string, viewer: Viewer) {
    const auth = await this.findEmployeeAuth(employeeId);
    const canSeeIdentity = viewer.role === 'tenant_admin';
    const data: any = await this.build(auth);
    if (!canSeeIdentity && data.profile) {
      delete data.profile.panMasked;
      delete data.profile.aadhaarMasked;
    }
    return { ...data, permissions: [], canEditHrFields: true, canSeeIdentity };
  }

  async updateEmployee(employeeId: string, dto: UpdateEmployeeProfileDto, editor: Viewer) {
    const auth = await this.findEmployeeAuth(employeeId);
    if (editor.role !== 'tenant_admin' && (dto.pan !== undefined || dto.aadhaar !== undefined)) {
      throw new ForbiddenException('Only the employee and their company admin can change identity numbers');
    }
    if (dto.managerId) {
      if (dto.managerId === employeeId) throw new BadRequestException('An employee cannot be their own manager');
      // Compared here as well: for a super admin the lookup is not limited to one company.
      const manager = await this.prisma.employee.findUnique({ where: { id: dto.managerId }, select: { tenantId: true } });
      if (!manager || manager.tenantId !== auth.tenantId) throw new BadRequestException('The manager must be an employee of your company');
    }

    const employeeData: Record<string, unknown> = {};
    const profileData: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(dto)) {
      if (value === undefined) continue;
      const parsed = value && DATE_FIELDS.includes(key) ? new Date(value as string) : value;
      (EMPLOYEE_FIELDS.includes(key) ? employeeData : profileData)[key] = parsed;
    }
    if (employeeData.joinedAt === null) delete employeeData.joinedAt; // required column
    if (Object.keys(employeeData).length > 0) {
      await this.prisma.employee.update({ where: { id: employeeId }, data: employeeData });
    }
    const editorName = await this.displayName(editor);
    if (Object.keys(dto).some((key) => EMPLOYMENT_FIELDS.includes(key) && (dto as any)[key] !== undefined)) {
      Object.assign(profileData, { employmentUpdatedAt: new Date(), employmentUpdatedBy: editorName });
    }
    await this.save(auth, profileData, editorName);
    return this.getEmployee(employeeId, editor);
  }

  /** Name shown in "Last updated ... by". */
  private async displayName(user: Viewer): Promise<string> {
    if (user.role === 'employee') {
      const employee = await this.prisma.employee.findUnique({ where: { email: user.email }, select: PERSON });
      return employee ? `${employee.firstName} ${employee.lastName}`.trim() : user.email;
    }
    const profile = await this.prisma.userProfile.findUnique({ where: { authId: user.id }, select: { fullName: true } });
    return profile?.fullName || user.email;
  }

  private async findAuth(where: { id: string } | { email: string }) {
    const auth = await this.prisma.auth.findUnique({ where });
    if (!auth) throw new NotFoundException('User not found');
    return auth;
  }

  async findEmployeeAuth(employeeId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId }, select: { email: true } });
    if (!employee) throw new NotFoundException(`Employee ${employeeId} not found`);
    return this.findAuth({ email: employee.email });
  }

  private async save(auth: { id: string; role: string; tenantId: string | null }, changes: object, editor?: string) {
    const data: Record<string, any> = editor ? { updatedBy: editor } : {};
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) continue;
      // An employee's name and job title live on the Employee record.
      if (auth.role === 'employee' && ['fullName', 'jobTitle'].includes(key)) continue;
      if (JSON_FIELDS.includes(key)) data[key] = value === null ? Prisma.DbNull : { ...value };
      else if (key === 'assets') data[key] = value === null ? Prisma.DbNull : (value as object[]).map((asset) => ({ ...asset }));
      else if (key === 'pan' || key === 'aadhaar') data[`${key}Encrypted`] = value && encryptText(value as string);
      else data[key] = value;
    }
    await this.prisma.userProfile.upsert({
      where: { authId: auth.id },
      create: { ...data, authId: auth.id, tenantId: auth.tenantId }, // the company of the profile's owner, from the database
      update: data,
    });
  }

  private async build(auth: any) {
    const stored = await this.prisma.userProfile.findUnique({
      where: { authId: auth.id },
      include: { manager: { select: PERSON } },
    });
    const profile = stored && withoutSecrets(stored);
    const account = { email: auth.email, role: auth.role, createdAt: auth.createdAt, lastLoginAt: auth.lastLoginAt };
    const base = { role: auth.role, account, profile, completion: profileCompletion(auth.role, profile) };

    if (auth.role === 'super_admin') return { ...base, stats: await this.platformStats() };

    const company = await this.prisma.company.findUnique({
      where: { id: auth.tenantId },
      include: { tenantModules: { include: { module: true } } },
    });
    const companyInfo = company && {
      name: company.name,
      domain: company.domain,
      email: company.email,
      status: company.status,
      createdAt: company.createdAt,
    };
    if (auth.role === 'tenant_admin') {
      const modules = (company?.tenantModules || [])
        .filter((tm: any) => tm.status === 'active')
        .map((tm: any) => tm.module.name);
      return {
        ...base,
        company: companyInfo && { ...companyInfo, plan: companyPlan(company as any).plan, modules },
        stats: await this.companyStats(modules.length),
      };
    }

    const employee = await this.prisma.employee.findUnique({ where: { email: auth.email }, select: EMPLOYEE });
    if (!employee) throw new NotFoundException('Employee record not found');
    const [stats, documents, directReports] = await Promise.all([
      this.employeeStats(employee.id, company, profile?.yearlyLeaveDays),
      this.prisma.employeeDocument.findMany({ where: { authId: auth.id }, select: { type: true } }),
      this.prisma.employee.findMany({ where: { email: { in: await this.reportEmails(employee.id) } }, select: PERSON }),
    ]);
    const abilities = { identity: encryptionEnabled() };
    const filled = {
      ...profile,
      permanentAddress: profile?.permanentSameAsCurrent ? profile.currentAddress : profile?.permanentAddress,
      pan: stored?.panEncrypted,
      aadhaar: stored?.aadhaarEncrypted,
      ...Object.fromEntries(documents.map((d: { type: string }) => [`${d.type}Document`, true])),
    };
    return {
      ...base,
      completion: profileCompletion('employee', filled, abilities),
      abilities,
      company: companyInfo && { name: companyInfo.name },
      employee,
      directReports,
      stats: { ...stats, personalDocuments: documents.length },
    };
  }

  private async reportEmails(managerId: string): Promise<string[]> {
    const reports = await this.prisma.userProfile.findMany({
      where: { managerId },
      select: { auth: { select: { email: true } } },
    });
    return reports.map((r: any) => r.auth.email);
  }

  private async employeeStats(employeeId: string, company: any, yearlyLeaveDays?: number | null) {
    const now = new Date();
    const period = financialYear(now);
    const [attendance, approved, pendingRequests] = await Promise.all([
      this.prisma.attendance.findMany({
        where: { employeeId, checkIn: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) } },
        select: { checkIn: true, status: true },
      }),
      this.prisma.leave.findMany({
        where: { employeeId, status: 'approved', endDate: { gte: period.from } },
        select: { startDate: true, endDate: true, type: true },
      }),
      this.prisma.leave.count({ where: { employeeId, status: 'pending' } }),
    ]);
    const attendanceDays = attendedDays(attendance);
    const weekdays = weekdaysSoFar(now);
    const balance = leaveBalance(approved, period, company?.leaveAllowances);
    const sum = (key: 'used' | 'total') => balance.reduce((days, row) => days + row[key], 0);
    return {
      leaveDaysLeft: (yearlyLeaveDays ?? sum('total')) - sum('used'),
      leaveYear: period.label,
      attendanceDays,
      weekdays,
      attendancePercent: attendancePercent(attendanceDays, weekdays),
      pendingRequests,
      nextHoliday: nextHoliday(company?.holidays, now),
    };
  }

  /** Counts are limited to the admin's company by the Prisma tenant filter. */
  private async companyStats(activeModules: number) {
    const [employees, admins, pendingLeaves] = await Promise.all([
      this.prisma.employee.count(),
      this.prisma.auth.count({ where: { role: 'tenant_admin' } }),
      this.prisma.leave.count({ where: { status: 'pending' } }),
    ]);
    return { employees, admins, pendingLeaves, activeModules };
  }

  private async platformStats() {
    const [companies, activeCompanies, pendingApprovals, users] = await Promise.all([
      this.prisma.company.count(),
      this.prisma.company.count({ where: { status: 'active', isActive: true } }),
      this.prisma.company.count({ where: { status: 'pending' } }),
      this.prisma.auth.count(),
    ]);
    return { companies, activeCompanies, pendingApprovals, users };
  }
}

/** Replaces the encrypted PAN and Aadhaar numbers by masked ones. */
function withoutSecrets({ panEncrypted, aadhaarEncrypted, ...profile }: any) {
  const masked = (stored: string | null, mask: (value: string) => string) => {
    if (!stored) return undefined;
    try {
      return mask(decryptText(stored));
    } catch {
      return 'Cannot be read'; // the key is missing or was changed; the rest of the profile still works
    }
  };
  return { ...profile, panMasked: masked(panEncrypted, maskPan), aadhaarMasked: masked(aadhaarEncrypted, maskAadhaar) };
}

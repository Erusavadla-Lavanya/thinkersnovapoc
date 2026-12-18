import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveDto } from './dto/create-leave.dto';
import { LEAVE_TYPES } from './leave.rules';
import { MailService } from '../mail/mail.service';

const formatDate = (d: Date) =>
  d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });

@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async create(data: CreateLeaveDto, user: any) {
    const startDate = new Date(data?.startDate);
    const endDate = new Date(data?.endDate);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate < startDate) {
      throw new BadRequestException('Valid startDate and endDate are required, with endDate on or after startDate');
    }
    if (data?.type && !(LEAVE_TYPES as readonly string[]).includes(data.type)) {
      throw new BadRequestException(`Leave type must be one of: ${LEAVE_TYPES.join(', ')}`);
    }
    let employeeId = data.employeeId;
    let employee: { id: string; firstName: string; lastName: string; tenantId: string } | null;
    if (user.role === 'employee') {
      employee = await this.prisma.employee.findUnique({
        where: { email: user.email },
      });
      if (!employee) {
        throw new BadRequestException('Employee record not found');
      }
      employeeId = employee.id;
    } else {
      // Tenant-scoped lookup: the employee must belong to the caller's company.
      employee = employeeId
        ? await this.prisma.employee.findUnique({ where: { id: employeeId } })
        : null;
      if (!employee) {
        throw new BadRequestException('A valid employeeId from your organization is required');
      }
    }

    const leave = await this.prisma.leave.create({
      data: {
        employeeId: employeeId as string,
        startDate,
        endDate,
        status: 'pending',
        type: data.type || 'annual',
        tenantId: '', // Set dynamically by Prisma extension
      }
    });

    // An employee's own request: tell the company admins so they can approve or reject it.
    if (user.role === 'employee') {
      const [company, admins] = await Promise.all([
        this.prisma.company.findUnique({ where: { id: employee.tenantId } }),
        this.prisma.auth.findMany({ where: { role: 'tenant_admin' } }),
      ]);
      await this.mailService.notify('leave_request_submitted', admins.map((a: { email: string }) => a.email), {
        name: `${employee.firstName} ${employee.lastName}`.trim(),
        companyName: company?.name || '',
        type: leave.type,
        startDate: formatDate(startDate),
        endDate: formatDate(endDate),
      });
    }

    return leave;
  }

  async findAll(user: any) {
    if (user.role === 'employee') {
      const employee = await this.prisma.employee.findUnique({
        where: { email: user.email },
      });
      if (!employee) return [];
      return this.prisma.leave.findMany({
        where: { employeeId: employee.id },
        orderBy: { startDate: 'desc' }
      });
    }
    return this.prisma.leave.findMany({
      orderBy: { startDate: 'desc' }
    });
  }

  async updateStatus(id: string, status: string) {
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      throw new BadRequestException('Status must be one of: pending, approved, rejected');
    }
    const leave = await this.prisma.leave.findUnique({ where: { id } });
    if (!leave) {
      throw new NotFoundException('Leave application not found');
    }

    const updated = await this.prisma.leave.update({
      where: { id },
      data: { status }
    });

    await this.prisma.systemLog.create({
      data: {
        action: 'LEAVE_STATUS_UPDATE',
        details: `Leave application ${id} status updated to: ${status}`,
      }
    });

    // Tell the employee when their request is approved or rejected.
    if (status !== 'pending' && status !== leave.status) {
      const employee = await this.prisma.employee.findUnique({ where: { id: leave.employeeId } });
      if (employee) {
        const company = await this.prisma.company.findUnique({ where: { id: leave.tenantId } });
        await this.mailService.notify('leave_status_update', employee.email, {
          name: `${employee.firstName} ${employee.lastName}`.trim(),
          companyName: company?.name || '',
          type: leave.type,
          status,
          startDate: formatDate(leave.startDate),
          endDate: formatDate(leave.endDate),
        });
      }
    }

    return updated;
  }
}

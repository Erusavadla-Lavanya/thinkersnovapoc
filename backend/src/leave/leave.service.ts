import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveDto } from './dto/create-leave.dto';

@Injectable()
export class LeaveService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateLeaveDto, user: any) {
    const startDate = new Date(data?.startDate);
    const endDate = new Date(data?.endDate);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate < startDate) {
      throw new BadRequestException('Valid startDate and endDate are required, with endDate on or after startDate');
    }
    if (data?.type && !['annual', 'sick', 'casual'].includes(data.type)) {
      throw new BadRequestException('Leave type must be one of: annual, sick, casual');
    }
    let employeeId = data.employeeId;
    if (user.role === 'employee') {
      const employee = await this.prisma.employee.findUnique({
        where: { email: user.email },
      });
      if (!employee) {
        throw new BadRequestException('Employee record not found');
      }
      employeeId = employee.id;
    } else {
      // Tenant-scoped lookup: the employee must belong to the caller's company.
      const employee = employeeId
        ? await this.prisma.employee.findUnique({ where: { id: employeeId } })
        : null;
      if (!employee) {
        throw new BadRequestException('A valid employeeId from your organization is required');
      }
    }

    return this.prisma.leave.create({
      data: {
        employeeId,
        startDate,
        endDate,
        status: 'pending',
        type: data.type || 'annual',
        tenantId: '', // Set dynamically by Prisma extension
      }
    });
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

    return updated;
  }
}

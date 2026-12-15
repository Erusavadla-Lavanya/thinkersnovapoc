import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePayrollDto } from './dto/create-payroll.dto';
import { UpdatePayrollDto } from './dto/update-payroll.dto';

@Injectable()
export class PayrollService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreatePayrollDto) {
    // Tenant-scoped lookup: the employee must belong to the caller's company.
    const employee = await this.prisma.employee.findUnique({ where: { id: data.employeeId } });
    if (!employee) {
      throw new BadRequestException('A valid employeeId from your organization is required');
    }
    if (data.deductions > data.grossAmount) {
      throw new BadRequestException('deductions cannot exceed grossAmount');
    }
    return this.prisma.payroll.create({
      data: {
        ...data,
        netAmount: data.grossAmount - data.deductions,
        tenantId: employee.tenantId,
      },
    });
  }

  async findAll(user: any) {
    if (user.role === 'employee') {
      // Resolve the employee record
      const employee = await this.prisma.employee.findUnique({
        where: { email: user.email },
      });
      if (!employee) return [];
      
      return this.prisma.payroll.findMany({
        where: { employeeId: employee.id },
      });
    }
    
    // Otherwise, return all for the active tenant (Prisma ORM extension will auto-scope this by tenantId)
    return this.prisma.payroll.findMany();
  }

  async findOne(id: string) {
    return this.prisma.payroll
      .findUniqueOrThrow({ where: { id } })
      .catch(() => {
        throw new NotFoundException(`Payroll record ${id} not found`);
      });
  }

  async findOneForUser(id: string, user: any) {
    const record = await this.findOne(id);
    if (user?.role === 'employee') {
      const employee = await this.prisma.employee.findUnique({
        where: { email: user.email },
      });
      if (!employee || record.employeeId !== employee.id) {
        // Same response as a missing record, so IDs of other employees' payslips are not confirmed.
        throw new NotFoundException(`Payroll record ${id} not found`);
      }
    }
    return record;
  }

  async update(id: string, data: UpdatePayrollDto) {
    await this.findOne(id);
    return this.prisma.payroll.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.payroll.delete({ where: { id } });
  }
}

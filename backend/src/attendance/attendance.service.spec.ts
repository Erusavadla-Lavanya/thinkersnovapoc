import { BadRequestException } from '@nestjs/common';
import { AttendanceService } from './attendance.service';

describe('AttendanceService.create', () => {
  const makeService = (employee: any) => {
    const prisma: any = {
      employee: { findUnique: jest.fn().mockResolvedValue(employee) },
      attendance: { create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'a1', ...data })) },
    };
    return { service: new AttendanceService(prisma), prisma };
  };
  const checkIn = new Date().toISOString();

  it('lets an employee check in without sending employeeId (taken from their login)', async () => {
    const { service, prisma } = makeService({ id: 'emp-1' });
    const res = await service.create({ checkIn, status: 'present' } as any, { role: 'employee', email: 'e@x.com' });
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({ where: { email: 'e@x.com' } });
    expect(res.employeeId).toBe('emp-1');
  });

  it('requires an admin to send employeeId', async () => {
    const { service, prisma } = makeService(null);
    await expect(service.create({ checkIn, status: 'present' } as any, { role: 'tenant_admin' })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an admin employeeId that is not in their organization', async () => {
    const { service } = makeService(null);
    await expect(
      service.create({ employeeId: '11111111-1111-4111-8111-111111111111', checkIn, status: 'present' } as any, { role: 'tenant_admin' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

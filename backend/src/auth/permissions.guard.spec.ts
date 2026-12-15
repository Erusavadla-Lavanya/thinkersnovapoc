import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsGuard } from './permissions.guard';

function contextFor(request: any): any {
  return { switchToHttp: () => ({ getRequest: () => request }) };
}

describe('PermissionsGuard', () => {
  const payrollModule = { id: 'mod-payroll', name: 'payroll' };
  let prisma: any;
  let guard: PermissionsGuard;

  beforeEach(() => {
    prisma = {
      module: { findUnique: jest.fn(async ({ where }: any) => (where.name === 'payroll' ? payrollModule : null)) },
      tenantModule: { findUnique: jest.fn() },
      rolePermission: { findMany: jest.fn(async () => [{ permission: 'read' }]) },
    };
    guard = new PermissionsGuard(new Reflector(), prisma);
  });

  const employee = { role: 'employee', tenantId: 'tenant-1' };

  it('checks module subscription for routes under the /api global prefix', async () => {
    prisma.tenantModule.findUnique.mockResolvedValue(null);
    await expect(
      guard.canActivate(contextFor({ method: 'GET', url: '/api/payroll?x=1', path: '/api/payroll', user: employee })),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.module.findUnique).toHaveBeenCalledWith({ where: { name: 'payroll' } });
  });

  it('allows reads when the module is active and the role has read permission', async () => {
    prisma.tenantModule.findUnique.mockResolvedValue({ status: 'active' });
    await expect(
      guard.canActivate(contextFor({ method: 'GET', url: '/api/payroll/abc', path: '/api/payroll/abc', user: employee })),
    ).resolves.toBe(true);
  });

  it('blocks writes when the role only has read permission', async () => {
    prisma.tenantModule.findUnique.mockResolvedValue({ status: 'active' });
    await expect(
      guard.canActivate(contextFor({ method: 'POST', url: '/api/payroll', path: '/api/payroll', user: employee })),
    ).rejects.toThrow(ForbiddenException);
  });

  it('does not treat look-alike paths as module routes', async () => {
    await expect(
      guard.canActivate(contextFor({ method: 'GET', url: '/api/payrollish', path: '/api/payrollish', user: employee })),
    ).resolves.toBe(true);
    expect(prisma.module.findUnique).not.toHaveBeenCalled();
  });
});

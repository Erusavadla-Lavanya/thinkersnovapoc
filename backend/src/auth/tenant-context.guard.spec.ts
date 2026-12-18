import { Reflector } from '@nestjs/core';
import { TenantContextGuard } from './tenant-context.guard';

const ADMIN = { id: 'sa', email: 'super@acme.com', role: 'super_admin', tenantId: null, employeeId: 'e1', company: null };
const EMPLOYEE = { id: 'u1', email: 'a@acme.com', role: 'employee', tenantId: 't1', company: { isActive: true } };

// The real service loads an ES-module library that Jest cannot read; only getPermissions is needed here.
jest.mock('./auth.service', () => ({ AuthService: class {} }));

function setup({ admin = ADMIN, employee = EMPLOYEE, query = {}, roles }: any = {}) {
  const request: any = { cognitoClaims: { sub: 'sub-1' }, query };
  const prisma: any = {
    auth: { findUnique: jest.fn(async ({ where }: any) => (where.cognitoSub ? admin : employee)) },
    employee: { findUnique: jest.fn(async () => ({ email: 'a@acme.com' })) },
  };
  const tenantContext: any = { setTenantId: jest.fn() };
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key: any) => (key === 'roles' ? roles : undefined));
  const guard = new TenantContextGuard(reflector, prisma, tenantContext, { getPermissions: (role: string) => [role] } as any);
  const context: any = { getHandler: () => null, getClass: () => null, switchToHttp: () => ({ getRequest: () => request }) };
  return { run: () => guard.canActivate(context), request, tenantContext };
}

describe('TenantContextGuard, own dashboard of a super admin', () => {
  it('continues as the linked employee, limited to that company', async () => {
    const t = setup({ query: { self: '1' }, roles: ['employee'] });
    await expect(t.run()).resolves.toBe(true);
    expect(t.request.user).toMatchObject({ id: 'u1', role: 'employee', tenantId: 't1', permissions: ['employee'], signedInAs: { id: 'sa' } });
    expect(t.tenantContext.setTenantId).toHaveBeenCalledTimes(1);
    expect(t.tenantContext.setTenantId).toHaveBeenCalledWith('t1');
  });

  it('loses the super admin rights while doing so', async () => {
    await expect(setup({ query: { self: '1' }, roles: ['super_admin'] }).run()).rejects.toThrow("role 'employee'");
  });

  it('refuses without a link, or when the linked login is not an employee', async () => {
    await expect(setup({ query: { self: '1' }, admin: { ...ADMIN, employeeId: null } }).run()).rejects.toThrow('No employee record');
    await expect(setup({ query: { self: '1' }, employee: { ...EMPLOYEE, role: 'tenant_admin' } }).run()).rejects.toThrow('No employee record');
    await expect(setup({ query: { self: '1' }, employee: { ...EMPLOYEE, company: { isActive: false } } }).run()).rejects.toThrow('inactive');
  });

  it('changes nothing without ?self=1, or for other roles', async () => {
    const plain = setup();
    await plain.run();
    expect(plain.request.user).toMatchObject({ id: 'sa', role: 'super_admin', tenantId: null });
    const other = setup({ admin: { ...ADMIN, role: 'tenant_admin', tenantId: 't9' }, query: { self: '1' } });
    await other.run();
    expect(other.request.user).toMatchObject({ role: 'tenant_admin', tenantId: 't9', signedInAs: undefined });
  });
});

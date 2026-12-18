import { OrganizationService, payrollMonths } from './organization.service';

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const makePrisma = (): any => ({
  company: { findUnique: jest.fn().mockResolvedValue({ name: 'Acme' }), count: jest.fn().mockResolvedValue(3) },
  employee: {
    count: jest.fn().mockResolvedValue(5),
    findMany: jest.fn().mockResolvedValue([{ id: 'e1', firstName: 'A', lastName: 'B', email: 'a@acme.com', company: { name: 'Acme' } }]),
  },
  attendance: { findMany: jest.fn().mockResolvedValue([{ employeeId: 'e1' }]) },
  leave: {
    count: jest.fn().mockResolvedValue(1),
    findMany: jest.fn().mockResolvedValueOnce([{ employeeId: 'e1' }, { employeeId: 'e2' }]).mockResolvedValueOnce([{ id: 'l1', employeeId: 'e1', type: 'sick' }]),
  },
  payroll: { groupBy: jest.fn().mockResolvedValue([]) },
  userProfile: { findMany: jest.fn().mockResolvedValue([{ assets: [{ name: 'Laptop' }], performanceScore: 4, auth: { email: 'a@acme.com' } }]) },
  announcement: { findMany: jest.fn().mockResolvedValue([]) },
  employeeDocument: { findMany: jest.fn().mockResolvedValue([{ auth: { email: 'a@acme.com' } }, { auth: { email: 'a@acme.com' } }]) },
});

describe('OrganizationService', () => {
  it('adds payroll up per month', () => {
    const group = (period: string, status: string, net: number) => ({ period: d(period), status, _sum: { grossAmount: net, netAmount: net }, _count: { _all: 1 } });
    expect(payrollMonths([group('2026-07-31', 'paid', 10), group('2026-07-01', 'draft', 5), group('2026-06-30', 'paid', 7)])).toMatchObject([
      { id: '2026-07', netAmount: 15, payslips: 2, status: 'draft' }, { id: '2026-06', netAmount: 7, status: 'paid' },
    ]);
  });

  it('counts each person once: present wins over leave', async () => {
    const result = await new OrganizationService(makePrisma()).overview({ role: 'tenant_admin', tenantId: 't1' });
    expect(result).toMatchObject({ name: 'Acme', companies: null, attendance: { present: 1, onLeave: 1, notIn: 3 }, assets: 1 });
    expect(result.leave.requests[0].employee).toMatchObject({ id: 'e1' });
  });

  it('names all companies for a super admin', async () => {
    expect(await new OrganizationService(makePrisma()).overview({ role: 'super_admin' })).toMatchObject({ name: 'All Companies', companies: 3 });
  });

  it('lists people without salary or email', async () => {
    const prisma = makePrisma();
    const [person] = await new OrganizationService(prisma).people();
    expect(person).toMatchObject({ companyName: 'Acme', documents: 2, performanceScore: 4 });
    expect(person).not.toHaveProperty('email');
    expect(JSON.stringify(prisma.employee.findMany.mock.calls)).not.toMatch(/monthly/);
  });
});

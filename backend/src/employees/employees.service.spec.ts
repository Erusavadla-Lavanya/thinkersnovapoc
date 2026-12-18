jest.mock('../auth/cognito.service', () => ({ CognitoService: class {} }));
import { EmployeesService } from './employees.service';

const row = { id: 'e1', employeeCode: 'E1', firstName: 'A', lastName: 'B', email: 'a@acme.com', department: 'HR', designation: 'Lead', monthlySalary: 9, monthlyDeductions: 1 };

describe('EmployeesService salary visibility', () => {
  const prisma: any = { employee: { findMany: jest.fn().mockResolvedValue([]), findUniqueOrThrow: jest.fn().mockResolvedValue(row) } };
  const service = new EmployeesService(prisma, {} as any, {} as any, {} as any);

  it('never selects or returns salaries for an employee', async () => {
    await service.findAll({ role: 'employee' });
    expect(Object.keys(prisma.employee.findMany.mock.calls[0][0].select).join()).not.toMatch(/monthly/);
    expect(Object.keys(await service.findOneFor('e1', { role: 'employee' })).join()).not.toMatch(/monthly/);
  });

  it('keeps them for the company admin', async () => {
    expect(await service.findOneFor('e1', { role: 'tenant_admin' })).toHaveProperty('monthlySalary', 9);
  });
});

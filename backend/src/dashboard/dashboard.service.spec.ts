import { financialYear, leaveBalance, leaveDaysBetween } from '../leave/leave.rules';
import { clockLabel, DashboardService } from './dashboard.service';

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const user = { id: 'u1', email: 'a@acme.com', tenantId: 't1' };

const makePrisma = (profile: any = null, approved: any[] = [], employee: any = { id: 'e1', firstName: 'A', lastName: 'B' }): any => ({
  employee: { findUnique: jest.fn().mockResolvedValue(employee), findMany: jest.fn().mockResolvedValue([]) },
  company: { findUnique: jest.fn().mockResolvedValue({ name: 'Acme', workdayEnd: '18:00', leaveAllowances: null }) },
  userProfile: { findUnique: jest.fn().mockResolvedValue(profile), findMany: jest.fn().mockResolvedValue([]) },
  leave: { findMany: jest.fn().mockResolvedValue(approved) },
  announcement: { findMany: jest.fn().mockResolvedValue([]) },
});

describe('leave rules', () => {
  it('uses the financial year from April to March', () => {
    expect(financialYear(d('2026-12-17')).label).toBe('FY 26–27');
    expect(financialYear(d('2026-03-31')).label).toBe('FY 25–26');
  });

  it('counts only days inside the year, per type', () => {
    const period = financialYear(d('2026-12-17'));
    const leaves = [
      { type: 'casual', startDate: d('2026-03-30'), endDate: d('2026-04-02') },
      { type: 'sick', startDate: d('2026-05-04'), endDate: d('2026-05-04') },
    ];
    expect(leaveDaysBetween(leaves, period)).toBe(3);
    expect(leaveBalance(leaves, period, { sick: 5 }).map((r) => [r.label, r.used, r.total])).toEqual([
      ['Casual', 2, 12], ['Sick', 1, 5], ['Earned', 0, 15], ['Optional', 0, 2],
    ]);
  });
});

describe('DashboardService', () => {
  it('formats the expected check-out', () => {
    expect([clockLabel('18:00'), clockLabel('00:05'), clockLabel('12:30')]).toEqual(['06:00 PM', '12:05 AM', '12:30 PM']);
  });

  it('works for an employee without any extra details', async () => {
    const result = await new DashboardService(makePrisma()).employeeOverview(user);
    expect(result).toMatchObject({ companyName: 'Acme', photo: null, assets: [], expectedOut: '06:00 PM', leave: { daysLeft: 39 } });
  });

  it('takes the approved days off the yearly number set by HR', async () => {
    const { from } = financialYear();
    const result = await new DashboardService(makePrisma({ yearlyLeaveDays: 24 }, [{ type: 'casual', startDate: from, endDate: from }])).employeeOverview(user);
    expect(result.leave.daysLeft).toBe(23);
  });

  it('never selects the salary or identity numbers', async () => {
    const prisma = makePrisma();
    await new DashboardService(prisma).employeeOverview(user);
    expect(Object.keys(prisma.employee.findUnique.mock.calls[0][0].select)).not.toContain('monthlySalary');
    expect(Object.keys(prisma.userProfile.findUnique.mock.calls[0][0].select).join()).not.toMatch(/Encrypted/);
  });

  it('fails when the login has no employee record', async () => {
    await expect(new DashboardService(makePrisma(null, [], null)).employeeOverview(user)).rejects.toThrow('Employee record not found');
  });
});

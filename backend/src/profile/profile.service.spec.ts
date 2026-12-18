import { ValidationPipe } from '@nestjs/common';
import { UpdateEmployeeProfileDto, UpdateMyProfileDto } from './dto/profile.dto';
import { attendedDays, maskAadhaar, maskPan, nextHoliday, profileCompletion, weekdaysSoFar } from './profile.rules';
import { ProfileService } from './profile.service';

const d = (s: string) => new Date(`${s}T09:00:00Z`);
const EMP_ID = '5b6f2c1e-8d3a-4c55-9f0e-1a2b3c4d5e6f';

const makePrisma = (auth: any, over: any = {}): any => ({
  auth: { findUnique: jest.fn().mockResolvedValue(auth), count: jest.fn().mockResolvedValue(1) },
  userProfile: { findUnique: jest.fn().mockResolvedValue(null), findMany: jest.fn().mockResolvedValue([]), upsert: jest.fn() },
  company: { findUnique: jest.fn().mockResolvedValue({ name: 'Acme', tenantModules: [], themeSettings: '{"plan":"basic"}' }), count: jest.fn().mockResolvedValue(3) },
  employee: {
    findUnique: jest.fn().mockResolvedValue({ id: EMP_ID, email: 'a@acme.com', firstName: 'A', lastName: 'B' }),
    findMany: jest.fn().mockResolvedValue([]), count: jest.fn().mockResolvedValue(5), update: jest.fn(),
  },
  attendance: { findMany: jest.fn().mockResolvedValue([]) },
  leave: { findMany: jest.fn().mockResolvedValue([]), count: jest.fn().mockResolvedValue(2) },
  announcement: { findMany: jest.fn().mockResolvedValue([]) },
  employeeDocument: { findMany: jest.fn().mockResolvedValue([]) },
  ...over,
});
const viewer = (role: string) => ({ id: 'u1', email: 'a@acme.com', role, permissions: [] });
const authRow = (role: string) => ({ id: 'u1', email: 'a@acme.com', role, tenantId: role === 'super_admin' ? null : 't1' });

describe('profile rules', () => {
  it('measures completion per role', () => {
    expect(profileCompletion('super_admin', null).percent).toBe(0);
    expect(profileCompletion('tenant_admin', { fullName: 'A', phone: '1' }).percent).toBe(50);
    expect(profileCompletion('employee', null).items.map((i) => i.key)).not.toContain('jobTitle');
  });

  it('masks identity numbers and finds the next holiday', () => {
    expect([maskPan('ABCDE0012F'), maskAadhaar('000000004589')]).toEqual(['ABCXXXX12X', 'XXXX XXXX 4589']);
    const holidays = [{ name: 'Holi', date: '2026-03-04' }, { name: 'Diwali', date: '2027-10-20' }];
    expect(nextHoliday(holidays, d('2026-12-17'))).toBe('Diwali – Oct 20');
    expect(nextHoliday(null)).toBeNull();
  });

  it('counts weekdays and attended days', () => {
    expect(weekdaysSoFar(new Date('2026-12-15T12:00:00Z'))).toBe(11);
    expect(attendedDays([
      { checkIn: d('2026-12-01'), status: 'present' }, { checkIn: d('2026-12-01'), status: 'present' },
      { checkIn: d('2026-12-02'), status: 'remote' }, { checkIn: d('2026-12-03'), status: 'absent' },
    ])).toBe(2);
  });
});

describe('ProfileService', () => {
  it('returns a different profile for each role', async () => {
    const get = (role: string) => new ProfileService(makePrisma(authRow(role))).getMine(viewer(role)) as Promise<any>;
    expect((await get('super_admin')).stats).toEqual({ companies: 3, activeCompanies: 3, pendingApprovals: 3, users: 1 });
    const admin = await get('tenant_admin');
    expect(admin.stats).toMatchObject({ employees: 5, pendingLeaves: 2 });
    expect(admin.company.plan).toBe('basic');
    const employee = await get('employee');
    expect(employee.employee.id).toBe(EMP_ID);
    expect(employee.company).toEqual({ name: 'Acme' });
  });

  it('never selects the salary', async () => {
    const prisma = makePrisma(authRow('employee'));
    await new ProfileService(prisma).getMine(viewer('employee'));
    expect(Object.keys(prisma.employee.findUnique.mock.calls[0][0].select)).not.toContain('monthlySalary');
  });

  it('splits admin changes between Employee and UserProfile', async () => {
    const prisma = makePrisma(authRow('employee'));
    await new ProfileService(prisma).updateEmployee(EMP_ID, { department: 'HR', grade: 'L5' }, viewer('tenant_admin'));
    expect(prisma.employee.update).toHaveBeenCalledWith({ where: { id: EMP_ID }, data: { department: 'HR' } });
    expect(prisma.userProfile.upsert.mock.calls[0][0].update).toEqual({
      updatedBy: 'a@acme.com', grade: 'L5', employmentUpdatedBy: 'a@acme.com', employmentUpdatedAt: expect.any(Date),
    });
  });

  it('rejects a manager who is the employee or is outside the company', async () => {
    const self = new ProfileService(makePrisma(authRow('employee')));
    await expect(self.updateEmployee(EMP_ID, { managerId: EMP_ID }, viewer('tenant_admin'))).rejects.toThrow('own manager');
    const prisma = makePrisma(authRow('employee'));
    prisma.employee.findUnique.mockResolvedValueOnce({ email: 'a@acme.com' }).mockResolvedValueOnce({ tenantId: 't2' });
    await expect(new ProfileService(prisma).updateEmployee(EMP_ID, { managerId: 'other' }, viewer('tenant_admin')))
      .rejects.toThrow('employee of your company');
    expect(prisma.userProfile.upsert).not.toHaveBeenCalled();
  });
});

describe('platform owner looking at an employee', () => {
  const service = () => new ProfileService(makePrisma(authRow('employee'), {
    userProfile: { findUnique: jest.fn().mockResolvedValue({ grade: 'L5', panEncrypted: 'x' }), findMany: jest.fn().mockResolvedValue([]), upsert: jest.fn() },
  }));

  it('gets no identity data, unlike the company admin', async () => {
    const seen = await service().getEmployee(EMP_ID, viewer('super_admin'));
    expect(seen.canSeeIdentity).toBe(false);
    expect(Object.keys(seen.profile).join()).not.toMatch(/pan|aadhaar/i);
    expect((await service().getEmployee(EMP_ID, viewer('tenant_admin'))).profile).toHaveProperty('panMasked');
  });

  it('cannot change identity numbers', async () => {
    await expect(service().updateEmployee(EMP_ID, { pan: 'ABCDE1234F' }, viewer('super_admin'))).rejects.toThrow('identity numbers');
  });
});

describe('profile DTOs', () => {
  const pipe = new ValidationPipe({ whitelist: true, transform: true });
  const parse = (metatype: any, body: any) => pipe.transform(body, { type: 'body', metatype });

  it('drops HR-managed and tenant fields sent by an employee', async () => {
    const dto = await parse(UpdateMyProfileDto, { phone: '+91 98989 88765', grade: 'L9', managerId: 'x', tenantId: 't2' });
    expect(Object.keys(dto).filter((k) => dto[k] !== undefined)).toEqual(['phone']);
  });

  it('validates nested values, phones and photos, and lets null clear a field', async () => {
    await expect(parse(UpdateMyProfileDto, { phone: 'abc' })).rejects.toThrow();
    await expect(parse(UpdateMyProfileDto, { primaryContact: { name: 'P' } })).rejects.toThrow();
    await expect(parse(UpdateMyProfileDto, { photo: 'data:image/svg+xml;base64,AAAA' })).rejects.toThrow();
    await expect(parse(UpdateEmployeeProfileDto, { phone: null, gender: 'Female' })).resolves.toMatchObject({ phone: null, gender: 'Female' });
    await expect(parse(UpdateEmployeeProfileDto, { performanceScore: 9 })).rejects.toThrow();
    await expect(parse(UpdateEmployeeProfileDto, { assets: [{ name: 'Laptop', serial: 'X1' }], performanceScore: '4.2' })).resolves.toMatchObject({ performanceScore: 4.2 });
    expect((await parse(UpdateMyProfileDto, { performanceScore: 5, yearlyLeaveDays: 99, assets: [] })).performanceScore).toBeUndefined();
  });
});

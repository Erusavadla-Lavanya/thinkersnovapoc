import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { encryptText, encryptionEnabled } from '../src/common/crypto.util';

/**
 * Puts the dashboard and profile of the design (Swathi Reddy, AiThinkers) in a LOCAL database: npm run sample-data
 *
 * npm run sample-data -- super@admin.com also shows this profile as "My Profile" of that super admin.
 *
 * Run it again to bring the dates up to date (check-in today, announcement "2h ago"). It only replaces rows of the
 * sample company; other companies are never touched. It does not create a login in Cognito.
 */
const url = process.env.DATABASE_URL || '';
if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) throw new Error('Sample data is only for a database on this computer.');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const DOMAIN = 'aithinkers.com';
const HR_ADMIN = `hr.admin@${DOMAIN}`;
const DAY = 86_400_000;
const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000);

const PEOPLE = [
  ['EMP-ABC101', 'Rajiv', 'Sharma', 'VP – People Operations'], ['EMP-ABC258', 'Swathi', 'Reddy', 'HR Manager'], ['EMP-ABC301', 'Kiran', 'Rao', 'HR Executive'],
  ['EMP-ABC302', 'Meera', 'Nair', 'Recruiter'], ['EMP-ABC303', 'Arjun', 'Das', 'HR Executive'], ['EMP-ABC304', 'Divya', 'Menon', 'Payroll Analyst'],
];
const ANNOUNCEMENTS: [string, string, string, number][] = [
  ['Q3 Performance Reviews — Aug 15', 'Complete self-assessments by Aug 12th.', 'Performance', 2],
  ['Updated WFH Policy — Sep 1', '3 days office, 2 days remote weekly.', 'Policy', 26],
  ['Company Offsite — Coorg Aug 23–25', 'Register by Aug 18. Travel covered.', 'Event', 50],
];
const DOCUMENTS: [string, string, string, number][] = [
  ['Updated WFH Policy', 'hr_policy', 'Three days in the office and two days remote every week.', 26],
  ['Performance Review Guide', 'hr_policy', 'How to write your self-assessment for the quarterly review.', 70],
  ['Offsite Travel Guide', 'hr_policy', 'Travel and stay for the company offsite are covered.', 240],
  ['Health Insurance Handbook', 'benefits', 'What the group health insurance covers and how to claim.', 400],
  ['Leave Policy', 'leave_policy', 'Casual 12, sick 10, earned 15 and optional 2 days per year.', 600],
  ['Code of Conduct', 'compliance', 'How we work with each other, with customers and with data.', 2400],
  ['Employee Handbook', 'hr_policy', 'Working hours, benefits and contacts at a glance.', 4000],
  ['Information Security Policy', 'compliance', 'Passwords, devices and how to report an incident.', 5200],
];

/** This financial year: casual 4, sick 2 and earned 6 days approved, three requests open. */
function leaves() {
  const now = new Date();
  const start = Date.UTC(now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1, 3, 1);
  const row = (type: string, offset: number, days: number) => ({
    type, status: 'approved', startDate: new Date(start + offset * DAY), endDate: new Date(start + (offset + days - 1) * DAY),
  });
  const ahead = (type: string, from: number, days: number) => {
    const first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + from * DAY;
    return { type, status: 'pending', startDate: new Date(first), endDate: new Date(first + (days - 1) * DAY) };
  };
  return [row('casual', 0, 4), row('sick', 5, 2), row('annual', 8, 6), ahead('sick', 3, 1), ahead('casual', 13, 2), ahead('annual', 68, 3)];
}

/** One closed entry per earlier weekday of this month, except the first one. */
function earlierDays() {
  const rows = [];
  const now = new Date();
  for (let date = 1; date < now.getDate(); date++) {
    const at = (hour: number, minute: number) => new Date(now.getFullYear(), now.getMonth(), date, hour, minute);
    if (![0, 6].includes(at(9, 2).getDay())) rows.push({ checkIn: at(9, 2), checkOut: at(18, 5), status: 'present' });
  }
  return rows.slice(1);
}

/** Checked in today at 09:02 local time and not checked out yet (before 09:02: just now). */
function checkIn() {
  const today = new Date();
  today.setHours(9, 2, 0, 0);
  return today > new Date() ? new Date() : today;
}

async function main() {
  const modules = await prisma.module.findMany();
  if (modules.length === 0) throw new Error('Run "npx prisma db seed" first: the module list is empty.');

  const year = new Date().getFullYear() + (new Date() > new Date(new Date().getFullYear(), 9, 20) ? 1 : 0);
  // Diwali as printed in the design; the real date is different every year.
  const settings = { workdayEnd: '18:00', holidays: [{ name: 'Diwali', date: `${year}-10-20` }], leaveAllowances: { casual: 12, sick: 10, annual: 15, optional: 2 } };
  const { id: tenantId } = await prisma.company.upsert({
    where: { domain: DOMAIN },
    create: { name: 'AiThinkers', domain: DOMAIN, email: HR_ADMIN, ...settings },
    update: settings,
  });
  await prisma.tenantModule.createMany({ data: modules.map((m) => ({ tenantId, moduleId: m.id, status: 'active' })), skipDuplicates: true });

  const ids: Record<string, { employeeId: string; authId: string }> = {};
  for (const [employeeCode, firstName, lastName, designation] of PEOPLE) {
    const email = `${firstName}.${lastName}@${DOMAIN}`.toLowerCase();
    const employee = await prisma.employee.upsert({
      where: { email },
      create: { employeeCode, firstName, lastName, email, designation, department: 'Human Resources', joinedAt: day('2022-01-15'), tenantId },
      update: {},
    });
    const auth = await prisma.auth.upsert({ where: { email }, create: { email, role: 'employee', tenantId }, update: {} });
    if (employee.tenantId !== tenantId || auth.tenantId !== tenantId) throw new Error(`${email} belongs to another company; nothing was changed for it.`);
    ids[firstName] = { employeeId: employee.id, authId: auth.id };
  }
  const { employeeId, authId } = ids.Swathi;

  const details = {
    managerId: ids.Rajiv.employeeId, officeLocation: 'Bangalore HQ', yearlyLeaveDays: 24, learningProgress: 68, performanceScore: 4.2,
    assets: [
      { name: 'MacBook Pro 14"', serial: 'AST-1042' }, { name: 'Dell 27" Monitor', serial: 'AST-1043' },
      { name: 'iPhone 14', serial: 'AST-1044' }, { name: 'Jabra Headset', serial: 'AST-1045' },
    ],
    dateOfBirth: day('1994-03-14'), gender: 'Female', nationality: 'Indian', bloodGroup: 'B+', maritalStatus: 'Single', tshirtSize: 'M',
    personalEmail: 'swathi.personal@gmail.com', phone: '+91 9898 988 765', alternatePhone: '+91 9898 988 766',
    employmentType: 'Full-time', workMode: 'Hybrid', businessUnit: 'People & Culture', grade: 'L5', team: 'AI Portal · Frontend', costCenter: 'CC-HR-1042',
    primaryContact: { name: 'Priya Reddy', relationship: 'Sister', phone: '+91 9876 543 210', alternatePhone: '+91 9123 456 789', address: '42, 3rd Cross, Indiranagar, Bangalore – 560 038' },
    secondaryContact: { name: 'Ramesh Reddy', relationship: 'Father', phone: '+91 9988 776 655', address: '12, Gandhi Nagar, Hyderabad – 500 001' },
    currentAddress: { line1: '42, 3rd Cross, Indiranagar', line2: 'Near Domlur Flyover', landmark: 'Opp. HDFC Bank', city: 'Bangalore', state: 'Karnataka', country: 'India', postalCode: '560 038' },
    permanentSameAsCurrent: true, employmentUpdatedAt: day('2022-01-15'), employmentUpdatedBy: 'HR Admin', updatedAt: day('2025-08-12'), updatedBy: 'Swathi Reddy',
    // Made-up numbers that look like the design once they are masked.
    ...(encryptionEnabled() ? { panEncrypted: encryptText('ABCDE0012F'), aadhaarEncrypted: encryptText('000000004589') } : {}),
  };
  await prisma.userProfile.upsert({ where: { authId }, create: { authId, tenantId, ...details }, update: details });
  for (const name of ['Kiran', 'Meera', 'Arjun', 'Divya']) {
    const report = { managerId: employeeId, assets: [{ name: 'Dell Latitude', serial: `AST-${2000 + name.length}${name.charCodeAt(0)}` }], learningProgress: 40 + name.length * 5 };
    await prisma.userProfile.upsert({ where: { authId: ids[name].authId }, create: { authId: ids[name].authId, tenantId, ...report }, update: report });
  }

  const own = { where: { tenantId, employeeId } };
  const row = { tenantId, employeeId };
  await prisma.$transaction([
    prisma.attendance.deleteMany(own),
    prisma.attendance.createMany({ data: [...earlierDays(), { checkIn: checkIn(), checkOut: null, status: 'present' }].map((entry) => ({ ...row, ...entry })) }),
    prisma.leave.deleteMany(own),
    prisma.leave.createMany({ data: leaves().map((leave) => ({ ...row, ...leave })) }),
    prisma.payroll.deleteMany(own),
    prisma.payroll.createMany({
      data: ['2026-05-31', '2026-06-30', '2026-07-31'].map((period) => ({
        ...row, period: day(period), grossAmount: 92_500, deductions: 8_300, netAmount: 84_200, status: 'paid',
      })),
    }),
    prisma.announcement.deleteMany({ where: { tenantId } }),
    prisma.announcement.createMany({
      data: ANNOUNCEMENTS.map(([title, text, tag, age]) => ({ tenantId, title, text, tag, createdBy: HR_ADMIN, createdAt: hoursAgo(age) })),
    }),
    prisma.knowledgeDocument.deleteMany({ where: { tenantId, title: { in: DOCUMENTS.map(([title]) => title) } } }),
    prisma.knowledgeDocument.createMany({
      data: DOCUMENTS.map(([title, category, content, age]) => ({
        tenantId, title, category, content, status: 'indexed', allowedRoles: ['tenant_admin', 'employee'], uploadedBy: HR_ADMIN, createdAt: hoursAgo(age),
      })),
    }),
  ]);
  const superAdmin = process.argv[2]?.toLowerCase();
  if (superAdmin) {
    const linked = await prisma.auth.updateMany({ where: { email: superAdmin, role: 'super_admin' }, data: { employeeId } });
    if (linked.count === 0) throw new Error(`${superAdmin} is not a super admin.`);
    console.log(`${superAdmin} now sees this profile as My Profile.`);
  }
  console.log(`Sample data is ready for swathi.reddy@${DOMAIN}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

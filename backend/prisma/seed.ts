import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
} from '@aws-sdk/client-cognito-identity-provider';

/**
 * Seeds only the reference data the application needs to run:
 *  - the module catalogue (auth, employees, payroll, attendance, leave)
 *  - role permissions per module
 *  - email templates
 *  - optionally ONE platform super admin, taken from environment variables
 *
 * It creates no demo companies, demo users or shared passwords, and it never
 * deletes existing data, so it is safe to run more than once.
 *
 * Every other login is created through the application itself:
 *  - companies + their admin: "Register your workspace" (approved by the super admin)
 *    or Super Admin → Register Tenant
 *  - employees: Tenant Admin → Employees → Add Employee
 *
 * To create the first super admin, set in backend/.env before seeding:
 *   SEED_SUPER_ADMIN_EMAIL="you@yourcompany.com"
 *   SEED_SUPER_ADMIN_PASSWORD="<a strong password that meets the Cognito policy>"
 */

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const MODULES = [
  { name: 'auth', remoteUrl: 'http://localhost:3001/remoteEntry.js', bundleName: 'auth', exposedModule: './App' },
  { name: 'employees', remoteUrl: 'http://localhost:3002/remoteEntry.js', bundleName: 'employees', exposedModule: './App' },
  { name: 'payroll', remoteUrl: 'http://localhost:3003/remoteEntry.js', bundleName: 'payroll', exposedModule: './App' },
  { name: 'attendance', remoteUrl: 'http://localhost:3004/remoteEntry.js', bundleName: 'attendance', exposedModule: './App' },
  { name: 'leave', remoteUrl: 'http://localhost:3000', bundleName: 'leave', exposedModule: './App' }, // loaded directly by Host
];

const ROLE_PERMISSIONS: { role: string; permission: string; module: string }[] = [
  { role: 'tenant_admin', permission: 'admin', module: 'employees' },
  { role: 'tenant_admin', permission: 'admin', module: 'payroll' },
  { role: 'tenant_admin', permission: 'admin', module: 'attendance' },
  { role: 'tenant_admin', permission: 'admin', module: 'leave' },
  { role: 'employee', permission: 'read', module: 'employees' },
  { role: 'employee', permission: 'read', module: 'payroll' },
  { role: 'employee', permission: 'write', module: 'attendance' },
  { role: 'employee', permission: 'write', module: 'leave' },
];

const EMAIL_TEMPLATES = [
  {
    name: 'tenant_invitation',
    subject: 'Welcome to HRMS! Your tenant invitation details',
    body: 'Hello,\n\nYour organization has been registered on HRMS.\nEmail: {{email}}\nTemporary Password: {{password}}\n\nPlease login and change your password immediately.',
  },
  {
    name: 'leave_status_update',
    subject: 'Leave Application Status Updated',
    body: 'Hello {{name}},\n\nYour leave application from {{startDate}} to {{endDate}} has been {{status}}.\n\nBest regards,\nHR Team',
  },
];

async function seedReferenceData() {
  const moduleIds: Record<string, string> = {};
  for (const m of MODULES) {
    const row = await prisma.module.upsert({
      where: { name: m.name },
      update: {},
      create: m,
    });
    moduleIds[m.name] = row.id;
  }
  console.log('Module catalogue ready');

  for (const p of ROLE_PERMISSIONS) {
    const moduleId = moduleIds[p.module];
    await prisma.rolePermission.upsert({
      where: { role_permission_moduleId: { role: p.role, permission: p.permission, moduleId } },
      update: {},
      create: { role: p.role, permission: p.permission, moduleId },
    });
  }
  console.log('Role permissions ready');

  for (const t of EMAIL_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { name: t.name },
      update: {},
      create: t,
    });
  }
  console.log('Email templates ready');
}

async function seedSuperAdmin() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('SEED_SUPER_ADMIN_EMAIL / SEED_SUPER_ADMIN_PASSWORD not set: no super admin created.');
    return;
  }

  const poolId = process.env.COGNITO_USER_POOL_ID;
  if (!poolId) {
    throw new Error('COGNITO_USER_POOL_ID is required to create the super admin login.');
  }
  const client = new CognitoIdentityProviderClient({ region: process.env.COGNITO_REGION || 'us-east-1' });

  let sub: string | undefined;
  try {
    const created = await client.send(
      new AdminCreateUserCommand({
        UserPoolId: poolId,
        Username: email,
        MessageAction: 'SUPPRESS',
        UserAttributes: [
          { Name: 'email', Value: email },
          { Name: 'email_verified', Value: 'true' },
        ],
      }),
    );
    sub = created.User?.Attributes?.find((a) => a.Name === 'sub')?.Value;
  } catch (err: any) {
    if (err?.name !== 'UsernameExistsException') throw err;
  }

  await client.send(
    new AdminSetUserPasswordCommand({ UserPoolId: poolId, Username: email, Password: password, Permanent: true }),
  );

  await prisma.auth.upsert({
    where: { email },
    update: { role: 'super_admin', tenantId: null, ...(sub ? { cognitoSub: sub } : {}) },
    create: { email, role: 'super_admin', tenantId: null, ...(sub ? { cognitoSub: sub } : {}) },
  });
  console.log(`Super admin ready: ${email}`);
}

async function main() {
  console.log('Seeding reference data (no demo users, nothing deleted)...');
  await seedReferenceData();
  await seedSuperAdmin();
  console.log('Seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { CognitoService } from '../auth/cognito.service';
import { RedisService } from '../auth/redis.service';
import { generateTemporaryPassword } from '../auth/password.util';
import { MailService } from '../mail/mail.service';

/** What employees may see of each other. Salary and deductions are for admins only. */
const DIRECTORY_COLUMNS = { id: true, employeeCode: true, firstName: true, lastName: true, email: true, department: true, designation: true } as const;

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cognitoService: CognitoService,
    private readonly redisService: RedisService,
    private readonly mailService: MailService,
  ) {}

  async create(data: CreateEmployeeDto) {
    const { password, ...employeeData } = data as any;
    employeeData.email = employeeData.email.toLowerCase().trim();

    // Check if employee already exists
    // Email and employeeCode are unique platform-wide, so check outside the tenant-scoped client.
    const [existingEmployee, existingAuth] = await Promise.all([
      this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM "Employee" WHERE email = ${employeeData.email} OR "employeeCode" = ${employeeData.employeeCode} LIMIT 1`,
      this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM "Auth" WHERE email = ${employeeData.email} LIMIT 1`,
    ]);

    if (existingEmployee.length > 0 || existingAuth.length > 0) {
      throw new BadRequestException('Employee already exists');
    }

    // 1. Create the Employee profile record
    const employee = await this.prisma.employee.create({
      data: {
        ...employeeData,
        tenantId: '', // Set dynamically by Prisma extension
      },
    });

    // 2. Provision credentials in AWS Cognito (passwords are never stored in PostgreSQL)
    const rawPassword = password || generateTemporaryPassword();
    const cognitoSub = await this.cognitoService.provisionCognitoUser(
      employeeData.email,
      rawPassword,
      'employee',
      employee.tenantId,
    );

    // 3. Create corresponding Auth profile record
    const auth = await this.prisma.auth.create({
      data: {
        email: employeeData.email,
        cognitoSub,
        role: 'employee',
        tenantId: employee.tenantId,
      },
      include: { company: true },
    });

    // Cache user profile in Redis
    await this.redisService.set(`user:${employeeData.email}`, JSON.stringify(auth));

    // Welcome email with the portal name, link and sign-in details (skipped quietly if SMTP is not set up).
    const company = await this.prisma.company.findUnique({ where: { id: employee.tenantId } });
    await this.mailService.notify('employee_welcome', employeeData.email, {
      name: `${employee.firstName} ${employee.lastName}`.trim(),
      companyName: company?.name || '',
      email: employeeData.email,
      passwordLine: password
        ? 'Password: the one your company admin gave you'
        : `Temporary password: ${rawPassword}`,
    });

    // Only echo a password we generated; never echo one the admin typed.
    return password ? employee : { ...employee, temporaryPassword: rawPassword };
  }

  async findAll(user: { role: string }) {
    if (user.role === 'employee') return this.prisma.employee.findMany({ select: DIRECTORY_COLUMNS });
    // A super admin sees every company, so the company is named next to each person.
    if (user.role === 'super_admin') return this.prisma.employee.findMany({ include: { company: { select: { name: true } } } });
    return this.prisma.employee.findMany();
  }

  async findOneFor(id: string, user: { role: string }) {
    const employee = await this.findOne(id);
    if (user.role !== 'employee') return employee;
    return Object.fromEntries(Object.keys(DIRECTORY_COLUMNS).map((key) => [key, (employee as any)[key]]));
  }

  async findOne(id: string) {
    return this.prisma.employee
      .findUniqueOrThrow({ where: { id } })
      .catch(() => {
        throw new NotFoundException(`Employee ${id} not found`);
      });
  }

  async update(id: string, data: UpdateEmployeeDto) {
    const oldEmployee = await this.findOne(id);
    const { password, ...employeeData } = data as any;
    if (employeeData.email) {
      employeeData.email = employeeData.email.toLowerCase().trim();
    }

    if (employeeData.email && employeeData.email !== oldEmployee.email) {
      // Emails are unique platform-wide, so check outside the tenant-scoped client.
      const [emailTakenEmployee, emailTakenAuth] = await Promise.all([
        this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM "Employee" WHERE email = ${employeeData.email} LIMIT 1`,
        this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM "Auth" WHERE email = ${employeeData.email} LIMIT 1`,
      ]);
      if (emailTakenEmployee.length > 0 || emailTakenAuth.length > 0) {
        throw new BadRequestException('Another account already uses that email');
      }
      // Change the sign-in email in Cognito first; if that fails nothing in the DB changes.
      await this.cognitoService.updateCognitoEmail(oldEmployee.email, employeeData.email);
    }

    // Update the Employee record
    const updatedEmployee = await this.prisma.employee.update({
      where: { id },
      data: employeeData,
    });

    // Also update corresponding Auth record if email changed
    const authUpdateData: any = {};
    if (employeeData.email) {
      authUpdateData.email = employeeData.email;
    }

    if (Object.keys(authUpdateData).length > 0) {
      const updatedAuth = await this.prisma.auth.update({
        where: { email: oldEmployee.email },
        data: authUpdateData,
        include: { company: true },
      });

      if (oldEmployee.email !== updatedAuth.email) {
        await this.redisService.del(`user:${oldEmployee.email}`);
      }
      await this.redisService.set(`user:${updatedAuth.email}`, JSON.stringify(updatedAuth));
    }

    // Password changes are managed in AWS Cognito
    if (password) {
      await this.cognitoService.setCognitoPassword(employeeData.email || oldEmployee.email, password);
    }

    return updatedEmployee;
  }

  async remove(id: string) {
    const employee = await this.findOne(id);

    // Delete corresponding Auth record
    try {
      await this.prisma.auth.delete({
        where: { email: employee.email },
      });
    } catch (err: any) {
      console.warn(`Could not delete Auth record for email ${employee.email}:`, err.message || err);
    }

    // Delete Cognito user (best effort)
    await this.cognitoService.deleteCognitoUser(employee.email);

    // Delete from Redis cache
    await this.redisService.del(`user:${employee.email}`);

    // Delete Employee record
    return this.prisma.employee.delete({ where: { id } });
  }
}

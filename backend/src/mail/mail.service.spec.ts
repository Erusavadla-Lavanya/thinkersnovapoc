import { MailService, render, toHtml } from './mail.service';
import { LeaveService } from '../leave/leave.service';

const SMTP_KEYS = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_PORT', 'MAIL_FROM', 'PORTAL_URL', 'FRONTEND_URL'];

describe('MailService', () => {
  const saved: Record<string, string | undefined> = {};
  beforeEach(() => SMTP_KEYS.forEach((k) => { saved[k] = process.env[k]; delete process.env[k]; }));
  afterEach(() => SMTP_KEYS.forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }));

  const prisma: any = { emailTemplate: { findUnique: jest.fn().mockResolvedValue(null) } };

  it('is disabled and sends nothing when SMTP is not configured', async () => {
    const mail = new MailService(prisma);
    expect(mail.enabled).toBe(false);
    await expect(mail.sendTemplate('employee_welcome', 'a@b.com', {})).resolves.toBe(false);
  });

  it('renders the template with portal name and link and sends it', async () => {
    process.env.SMTP_HOST = 'smtp.example.com';
    process.env.SMTP_USER = 'hr@example.com';
    process.env.SMTP_PASS = 'x';
    process.env.PORTAL_URL = 'https://hrms.example.com/';
    const mail = new MailService(prisma);
    const sendMail = jest.fn().mockResolvedValue({});
    (mail as any).transporter = { sendMail };

    await expect(
      mail.sendTemplate('employee_welcome', 'new@acme.com', {
        name: 'Asha Rao', companyName: 'Acme', email: 'new@acme.com', passwordLine: 'Temporary password: T3mp!',
      }),
    ).resolves.toBe(true);

    const msg = sendMail.mock.calls[0][0];
    expect(msg.to).toBe('new@acme.com');
    expect(msg.from).toBe('hr@example.com');
    expect(msg.subject).toBe('Welcome to Acme HRMS');
    expect(msg.text).toContain('Hello Asha Rao');
    expect(msg.text).toContain('Portal: Acme HRMS');
    expect(msg.text).toContain('Link: https://hrms.example.com');
    expect(msg.text).toContain('Temporary password: T3mp!');
    expect(msg.html).toContain('<a href="https://hrms.example.com"');
  });

  it('adds the portal link to a stored template that lacks it', async () => {
    process.env.SMTP_HOST = 'h'; process.env.SMTP_USER = 'u'; process.env.SMTP_PASS = 'p';
    const stored: any = { emailTemplate: { findUnique: jest.fn().mockResolvedValue({ subject: 'Hi {{name}}', body: 'Leave {{status}}' }) } };
    const mail = new MailService(stored);
    const sendMail = jest.fn().mockResolvedValue({});
    (mail as any).transporter = { sendMail };
    await mail.sendTemplate('leave_status_update', 'e@x.com', { name: 'Ravi', status: 'approved', companyName: 'Wipro' });
    const msg = sendMail.mock.calls[0][0];
    expect(msg.subject).toBe('Hi Ravi');
    expect(msg.text).toBe('Leave approved\n\nPortal: Wipro HRMS\nLink: http://localhost:3000');
  });

  it('never throws when the SMTP server fails', async () => {
    process.env.SMTP_HOST = 'h'; process.env.SMTP_USER = 'u'; process.env.SMTP_PASS = 'p';
    const mail = new MailService(prisma);
    (mail as any).transporter = { sendMail: jest.fn().mockRejectedValue(new Error('auth failed')) };
    await expect(mail.sendTemplate('tenant_invitation', 'a@b.com', {})).resolves.toBe(false);
  });

  it('notify does not wait for the mail server locally, but does on Lambda', async () => {
    const mail = new MailService(prisma);
    let finish!: (v: boolean) => void;
    jest.spyOn(mail, 'sendTemplate').mockReturnValue(new Promise<boolean>((r) => (finish = r)));
    await expect(mail.notify('employee_welcome', 'a@b.com', {})).resolves.toBeUndefined();

    process.env.AWS_LAMBDA_FUNCTION_NAME = 'fn';
    try {
      let done = false;
      const p = mail.notify('employee_welcome', 'a@b.com', {}).then(() => (done = true));
      await Promise.resolve();
      expect(done).toBe(false);
      finish(true);
      await p;
      expect(done).toBe(true);
    } finally {
      delete process.env.AWS_LAMBDA_FUNCTION_NAME;
    }
  });

  it('escapes HTML in values', () => {
    expect(render('{{a}}-{{ b }}-{{missing}}', { a: '1', b: '2' })).toBe('1-2-');
    expect(toHtml('<b>x</b>', 'T')).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('LeaveService emails', () => {
  const leave = {
    id: 'l1', employeeId: 'e1', tenantId: 't1', type: 'casual', status: 'pending',
    startDate: new Date('2026-12-20T00:00:00Z'), endDate: new Date('2026-12-22T00:00:00Z'),
  };
  const makePrisma = () => ({
    leave: {
      findUnique: jest.fn().mockResolvedValue(leave),
      update: jest.fn().mockResolvedValue({ ...leave, status: 'approved' }),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'l2', ...data })),
    },
    systemLog: { create: jest.fn().mockResolvedValue({}) },
    employee: { findUnique: jest.fn().mockResolvedValue({ id: 'e1', tenantId: 't1', firstName: 'Ravi', lastName: 'K', email: 'ravi@wipro.com' }) },
    company: { findUnique: jest.fn().mockResolvedValue({ id: 't1', name: 'Wipro' }) },
    auth: { findMany: jest.fn().mockResolvedValue([{ email: 'admin@wipro.com' }]) },
  });

  it('emails the employee when leave is approved', async () => {
    const prisma: any = makePrisma();
    const mail: any = { notify: jest.fn().mockResolvedValue(undefined) };
    await new LeaveService(prisma, mail).updateStatus('l1', 'approved');
    expect(mail.notify).toHaveBeenCalledWith('leave_status_update', 'ravi@wipro.com', expect.objectContaining({
      name: 'Ravi K', companyName: 'Wipro', status: 'approved', startDate: '20 Dec 2026', endDate: '22 Dec 2026',
    }));
  });

  it('emails the company admins when an employee applies', async () => {
    const prisma: any = makePrisma();
    const mail: any = { notify: jest.fn().mockResolvedValue(undefined) };
    await new LeaveService(prisma, mail).create(
      { startDate: '2026-12-20', endDate: '2026-12-22', type: 'sick' },
      { role: 'employee', email: 'ravi@wipro.com' },
    );
    expect(prisma.auth.findMany).toHaveBeenCalledWith({ where: { role: 'tenant_admin' } });
    expect(mail.notify).toHaveBeenCalledWith('leave_request_submitted', ['admin@wipro.com'], expect.objectContaining({
      name: 'Ravi K', companyName: 'Wipro', type: 'sick',
    }));
  });
});

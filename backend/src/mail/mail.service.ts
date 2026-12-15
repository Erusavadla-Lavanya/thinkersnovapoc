import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

export type TemplateName =
  | 'tenant_invitation'
  | 'tenant_registration_received'
  | 'tenant_approved'
  | 'employee_welcome'
  | 'leave_request_submitted'
  | 'leave_status_update';

/**
 * Built-in templates, used when the EmailTemplate table has no row with that name.
 * Placeholders: {{name}} style. Every email also gets a footer with the portal name and link.
 */
export const DEFAULT_TEMPLATES: Record<TemplateName, { subject: string; body: string }> = {
  tenant_invitation: {
    subject: 'Welcome to {{portalName}} – your admin account is ready',
    body:
      'Hello,\n\nYour organization {{companyName}} has been registered on HRMS. You are the company admin.\n\n' +
      'Sign-in email: {{email}}\nTemporary password: {{password}}\n\n' +
      'Sign in at {{portalUrl}} and change your password using "Forgot password?" on the login page.',
  },
  tenant_registration_received: {
    subject: 'We received your registration for {{companyName}}',
    body:
      'Hello,\n\nThank you for registering {{companyName}} on HRMS.\n\n' +
      'Your account is pending approval. Once a Super Admin activates it, you can sign in at {{portalUrl}} with {{email}} and the password you chose.',
  },
  tenant_approved: {
    subject: '{{companyName}} is approved – you can sign in now',
    body:
      'Hello,\n\nGood news: {{companyName}} has been approved on HRMS.\n\n' +
      'Sign in at {{portalUrl}} with {{email}} and the password you chose at registration.',
  },
  employee_welcome: {
    subject: 'Welcome to {{portalName}}',
    body:
      'Hello {{name}},\n\n{{companyName}} has added you to its HRMS employee portal.\n\n' +
      'Portal: {{portalName}}\nLink: {{portalUrl}}\nSign-in email: {{email}}\n{{passwordLine}}\n\n' +
      'After signing in you can check in and out, apply for leave and view your payslips. ' +
      'You can change your password any time with "Forgot password?" on the login page.',
  },
  leave_request_submitted: {
    subject: 'New leave request from {{name}}',
    body:
      'Hello,\n\n{{name}} has applied for {{type}} leave from {{startDate}} to {{endDate}}.\n\n' +
      'Review and approve or reject it in the Leave section of {{portalName}}: {{portalUrl}}',
  },
  leave_status_update: {
    subject: 'Your leave request has been {{status}}',
    body:
      'Hello {{name}},\n\nYour {{type}} leave application from {{startDate}} to {{endDate}} has been {{status}}.\n\n' +
      'View your leave history in {{portalName}}: {{portalUrl}}\n\nBest regards,\nHR Team',
  },
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter | null = null;
  private readonly from: string;

  constructor(private readonly prisma: PrismaService) {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER?.trim();
    // Google shows app passwords as 'abcd efgh ijkl mnop'; the spaces are not part of the password.
    const pass = process.env.SMTP_PASS?.replace(/\s+/g, '');
    const port = Number(process.env.SMTP_PORT) || 587;
    this.from = process.env.MAIL_FROM || user || '';
    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        // 465 = implicit TLS; 587/25 = STARTTLS upgrade
        secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      this.logger.log(`Email sending enabled via ${host}:${port}`);
      // Check the SMTP sign-in once at startup so a wrong user or password shows up immediately.
      if (process.env.NODE_ENV !== 'test') this.transporter
        .verify()
        .then(() => this.logger.log('SMTP sign-in OK'))
        .catch((err: any) =>
          this.logger.warn(
            `SMTP sign-in failed: ${err?.message || err}. For Gmail, SMTP_USER must be the full Gmail/Workspace address ` +
              'and SMTP_PASS a 16-character App Password (2-Step Verification on).',
          ),
        );
    } else {
      this.logger.warn('Email sending disabled: set SMTP_HOST, SMTP_USER and SMTP_PASS to enable it.');
    }
  }

  get enabled(): boolean {
    return this.transporter !== null;
  }

  /** Portal link used in every email. PORTAL_URL, else FRONTEND_URL, else local dev URL. */
  portalUrl(): string {
    return (process.env.PORTAL_URL || process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
  }

  portalName(companyName?: string | null): string {
    return companyName ? `${companyName} HRMS` : 'HRMS';
  }

  /**
   * Renders a template and sends it. Never throws: email problems are logged and must not
   * block tenant creation, employee creation or leave actions.
   */
  async sendTemplate(name: TemplateName, to: string | string[], vars: Record<string, string>): Promise<boolean> {
    const recipients = (Array.isArray(to) ? to : [to]).map((r) => r?.trim()).filter(Boolean);
    if (!this.transporter || recipients.length === 0) return false;
    try {
      const allVars = { portalUrl: this.portalUrl(), portalName: this.portalName(vars.companyName), ...vars };
      const template = await this.loadTemplate(name);
      const subject = render(template.subject, allVars).replace(/[\r\n]+/g, ' ');
      let text = render(template.body, allVars);
      // Templates edited by a super admin may not include the link; always add it.
      if (!text.includes(allVars.portalUrl)) {
        text += `\n\nPortal: ${allVars.portalName}\nLink: ${allVars.portalUrl}`;
      }
      await this.transporter.sendMail({
        from: this.from,
        to: recipients.join(', '),
        subject,
        text,
        html: toHtml(text, allVars.portalName),
      });
      this.logger.log(`Email "${name}" sent to ${recipients.length} recipient(s)`);
      return true;
    } catch (err: any) {
      this.logger.warn(`Email "${name}" could not be sent: ${err?.message || err}`);
      return false;
    }
  }

  private async loadTemplate(name: TemplateName) {
    try {
      const row = await this.prisma.emailTemplate.findUnique({ where: { name } });
      if (row?.subject && row?.body) return { subject: row.subject, body: row.body };
    } catch {
      // fall back to the built-in template
    }
    return DEFAULT_TEMPLATES[name];
  }
}

export function render(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, key) => (vars[key] ?? ''));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Plain text → simple HTML email: escaped text, line breaks kept, http(s) links clickable. */
export function toHtml(text: string, title: string): string {
  const body = escapeHtml(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#2563eb">$1</a>')
    .replace(/\n/g, '<br>');
  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;background:#f1f5f9;padding:24px">' +
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden">' +
    `<div style="background:#1e3a8a;color:#ffffff;padding:16px 24px;font-size:18px;font-weight:bold">${escapeHtml(title)}</div>` +
    `<div style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6">${body}</div>` +
    '</div></div>'
  );
}

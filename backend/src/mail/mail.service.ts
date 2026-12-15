import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';

import { DEFAULT_TEMPLATES, TemplateName } from './templates';

export { DEFAULT_TEMPLATES };
export type { TemplateName };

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
        // Reuse one connection for consecutive emails instead of signing in every time.
        pool: true,
        maxConnections: 2,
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
   * Sends an email without making the user wait for the mail server. On AWS Lambda the send is
   * awaited, because Lambda may freeze background work once the response is returned.
   */
  async notify(name: TemplateName, to: string | string[], vars: Record<string, string>): Promise<void> {
    const sending = this.sendTemplate(name, to, vars);
    if (process.env.AWS_LAMBDA_FUNCTION_NAME) await sending;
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

// Email templates shared by MailService and prisma/seed.ts. No framework imports here.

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

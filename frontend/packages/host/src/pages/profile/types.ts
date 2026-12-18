export type ProfileRole = 'employee' | 'tenant_admin' | 'super_admin';

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string | null;
}

export interface CompletionItem {
  key: string;
  label: string;
  tab: string;
  required: boolean;
  done: boolean;
}

/** Response of GET /profile/me and GET /profile/employees/:id; the blocks present depend on the role. */
export interface ProfileData {
  role: ProfileRole;
  account: { email: string; role: string; createdAt: string; lastLoginAt: string | null };
  profile: Record<string, any> | null;
  completion: { percent: number; items: CompletionItem[] };
  permissions: string[];
  canEditHrFields: boolean;
  /** False for a super admin looking at an employee: no PAN, Aadhaar or personal documents. */
  canSeeIdentity: boolean;
  stats: Record<string, any>;
  employee?: Person & { employeeCode: string; email: string; department?: string | null; joinedAt: string };
  directReports?: Person[];
  /** Employees only: whether the server can store identity data encrypted. */
  abilities?: { identity: boolean };
  company?: {
    name: string;
    domain?: string;
    email?: string | null;
    status?: string;
    plan?: string;
    modules?: string[];
    createdAt?: string;
  } | null;
}

export interface Asset {
  name: string;
  serial?: string | null;
}

export type SaveProfile = (changes: Record<string, unknown>) => Promise<void>;

export const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

/** "Jan 15" */
export const monthDay = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }) : '';

export const formatDate = (value?: string | null, options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' }) =>
  value ? new Date(value).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options }) : '';

/** "3 yrs 7 mo" since the given date. */
export function tenure(since: string, now = new Date()): string {
  const start = new Date(since);
  let months = (now.getUTCFullYear() - start.getUTCFullYear()) * 12 + now.getUTCMonth() - start.getUTCMonth();
  if (now.getUTCDate() < start.getUTCDate()) months -= 1;
  if (months < 1) return 'Less than a month';
  const years = Math.floor(months / 12);
  return [years && `${years} yr${years > 1 ? 's' : ''}`, months % 12 && `${months % 12} mo`].filter(Boolean).join(' ');
}

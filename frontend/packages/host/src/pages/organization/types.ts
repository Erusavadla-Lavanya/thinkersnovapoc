import type { Announcement, Person } from '../../components/layout/useEmployeeOverview';

export type AdminRole = 'super_admin' | 'tenant_admin';

interface Employee extends Person {
  employeeCode: string;
  department?: string | null;
}

export interface LeaveRequest {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  employee: (Employee & { company: { name: string } }) | null;
}

/** GET /dashboard/organization: one company, or all companies for a super admin. */
export interface Organization {
  name: string;
  companies: number | null;
  employees: number;
  attendance: { present: number; onLeave: number; notIn: number };
  leave: { pending: number; requests: LeaveRequest[] };
  payroll: { id: string; period: string; grossAmount: number; netAmount: number; payslips: number; status: string }[];
  assets: number;
  announcements: Announcement[];
}

/** One row of GET /dashboard/people. */
export interface StaffMember extends Employee {
  companyName: string;
  assets: { name: string; serial?: string | null }[];
  performanceScore: number | null;
  learningProgress: number | null;
  manager: string | null;
  documents: number;
}

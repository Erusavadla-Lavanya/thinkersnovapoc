import { useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  designation?: string | null;
}

export interface Announcement {
  id: string;
  title: string;
  text: string;
  tag: string;
  createdAt: string;
}

/** Response of GET /dashboard/employee. */
export interface EmployeeOverview {
  employee: Person & { employeeCode: string; email: string; department?: string | null; joinedAt: string };
  companyName: string;
  photo: string | null;
  officeLocation: string | null;
  expectedOut: string;
  leave: { year: string; daysLeft: number; balance: { type: string; label: string; used: number; total: number }[] };
  assets: { name: string; serial?: string | null }[];
  performance: { score: number | null; learning: number | null };
  manager: Person | null;
  directReports: Person[];
  announcements: Announcement[];
}

export const fullName = (p: Person) => `${p.firstName} ${p.lastName}`.trim();

/** Loaded once for the employee's dashboard and pages; again on every page change. */
export function useEmployeeOverview(user: any, pathname: string) {
  const [overview, setOverview] = useState<EmployeeOverview | null>(null);
  const [error, setError] = useState('');
  const email = user?.role === 'employee' ? user.email : null;

  useEffect(() => {
    setOverview(null);
    setError('');
  }, [email]);
  useEffect(() => {
    if (!email) return undefined;
    let cancelled = false;
    apiRequest('/dashboard/employee')
      .then((data) => !cancelled && setOverview(data))
      .catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [email, pathname]);

  return { overview, error: overview ? '' : error };
}

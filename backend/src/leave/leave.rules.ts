/** Pure leave rules, kept apart from the services so they are easy to test. */

export const LEAVE_TYPES = ['casual', 'sick', 'annual', 'optional'] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];
const LABELS: Record<LeaveType, string> = { casual: 'Casual', sick: 'Sick', annual: 'Earned', optional: 'Optional' };

/** Days per financial year, used for companies without their own numbers (Company.leaveAllowances). */
const DEFAULT_ALLOWANCES: Record<LeaveType, number> = { casual: 12, sick: 10, annual: 15, optional: 2 };

interface LeaveDates {
  startDate: Date;
  endDate: Date;
}
interface Period {
  from: Date;
  to: Date;
}

/** First and last day of the financial year (1 April to 31 March) that contains `now`. */
export function financialYear(now = new Date()) {
  const year = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const short = (y: number) => String(y % 100).padStart(2, '0');
  return { from: new Date(Date.UTC(year, 3, 1)), to: new Date(Date.UTC(year + 1, 2, 31)), label: `FY ${short(year)}–${short(year + 1)}` };
}

/** Calendar days of leave that fall inside the period, both ends included. */
export function leaveDaysBetween(leaves: LeaveDates[], period: Period): number {
  const day = 86_400_000;
  const floor = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return leaves.reduce((sum, leave) => {
    const start = Math.max(floor(leave.startDate), period.from.getTime());
    const end = Math.min(floor(leave.endDate), period.to.getTime());
    return end < start ? sum : sum + (end - start) / day + 1;
  }, 0);
}

export const allowances = (stored: unknown): Record<LeaveType, number> => ({ ...DEFAULT_ALLOWANCES, ...((stored as object) || {}) });

/** Used and total days per leave type, from the approved leave of the period. */
export function leaveBalance(approved: (LeaveDates & { type: string })[], period: Period, stored: unknown) {
  const totals = allowances(stored);
  return LEAVE_TYPES.map((type) => ({
    type, label: LABELS[type], used: leaveDaysBetween(approved.filter((l) => l.type === type), period), total: totals[type],
  }));
}

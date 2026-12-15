import type { FinalStatus, TaskRecord } from '../agents/types';

/** Checks with these ids are informational and never make a task fail. */
export const isRequiredCheck = (id: string) => !id.startsWith('info:');

/**
 * Status rules (never COMPLETED when a required check failed or did not run,
 * or a critical review issue is still open).
 */
export function decideStatus(rec: TaskRecord): FinalStatus {
  if (rec.error) return 'FAILED';
  if (rec.blockedReason) return 'BLOCKED';
  if (rec.type === 'explain') return 'COMPLETED';
  const openCritical = rec.reviewIssues.some((i) => i.severity === 'critical' && !i.resolved);
  const openWarnings = rec.reviewIssues.some((i) => i.severity === 'warning' && !i.resolved);
  if (rec.type === 'review') return openCritical || openWarnings ? 'COMPLETED WITH WARNINGS' : 'COMPLETED';

  const required = rec.finalChecks.filter((c) => isRequiredCheck(c.id));
  const badCheck = required.some((c) => c.status === 'FAILED' || c.status === 'NOT_RUN');
  if (rec.changes.length === 0) return 'FAILED'; // a feature or bug task that changed nothing
  if (required.length === 0 || badCheck || openCritical || rec.agentErrors.length > 0) return 'PARTIALLY COMPLETED';
  const noTests = rec.finalChecks.some((c) => c.status === 'NO_TESTS');
  if (openWarnings || noTests || rec.remainingIssues.length > 0) return 'COMPLETED WITH WARNINGS';
  return 'COMPLETED';
}

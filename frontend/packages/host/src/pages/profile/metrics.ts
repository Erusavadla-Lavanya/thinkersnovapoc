import type { ProfileData } from './types';

/** Days left of this financial year, the same number as on the dashboard. */
export function leaveCard({ stats }: ProfileData) {
  const days = stats.leaveDaysLeft;
  return { value: `${days} day${days === 1 ? '' : 's'}`, label: 'Leave Balance', badge: String(stats.leaveYear) };
}

export function learningCard(percent?: number | null) {
  if (percent == null) return { value: '—' };
  return { value: `${percent}%`, badge: percent >= 100 ? 'Completed' : percent >= 50 ? 'On track' : 'In progress' };
}

export function performanceCard(score?: number | null) {
  if (score == null) return { value: '—' };
  return { value: `${score} / 5`, badge: score >= 4 ? 'Strong' : score >= 3 ? 'Good' : 'Needs focus' };
}

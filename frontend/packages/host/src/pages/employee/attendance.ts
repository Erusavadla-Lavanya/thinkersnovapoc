/** Small date helpers shared by the employee dashboard sections. */

export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

export const activeLogOf = (logs: any[]) => logs.find((log: any) => !log.checkOut);

export function hoursLogged(activeLog: any): string | null {
  if (!activeLog) return null;
  const mins = Math.max(0, Math.floor((Date.now() - new Date(activeLog.checkIn).getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

/** "Earned" is the design's name for annual leave. */
export const leaveLabel = (type: string) => (type === 'annual' ? 'Earned' : type.charAt(0).toUpperCase() + type.slice(1));

export const leaveDays = (l: any) =>
  Math.max(1, Math.round((new Date(l.endDate).getTime() - new Date(l.startDate).getTime()) / 86400000) + 1);

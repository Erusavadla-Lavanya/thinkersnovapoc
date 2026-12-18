/** Pure profile rules, kept apart from the service so they are easy to test. */

interface CompletionField {
  key: string;
  label: string;
  tab: 'personal' | 'emergency' | 'address' | 'documents';
  required: boolean;
  /** Only counted when the server can store identity data encrypted. */
  needs?: 'identity';
}

const PHOTO: CompletionField = { key: 'photo', label: 'Profile photo', tab: 'personal', required: false };
const PHONE: CompletionField = { key: 'phone', label: 'Contact number', tab: 'personal', required: true };
const FULL_NAME: CompletionField = { key: 'fullName', label: 'Full name', tab: 'personal', required: true };

/** What each role has to fill in. HR-managed fields are left out: the employee cannot complete them. */
const COMPLETION_FIELDS: Record<string, CompletionField[]> = {
  employee: [
    PHONE,
    { key: 'alternatePhone', label: 'Alternate number', tab: 'personal', required: false },
    { key: 'personalEmail', label: 'Personal email', tab: 'personal', required: false },
    { key: 'bloodGroup', label: 'Blood group', tab: 'personal', required: false },
    { key: 'maritalStatus', label: 'Marital status', tab: 'personal', required: false },
    { key: 'tshirtSize', label: 'T-shirt size', tab: 'personal', required: false },
    PHOTO,
    { key: 'primaryContact', label: 'Emergency contact', tab: 'emergency', required: true },
    { key: 'secondaryContact', label: 'Second emergency contact', tab: 'emergency', required: false },
    { key: 'currentAddress', label: 'Current address', tab: 'address', required: true },
    { key: 'permanentAddress', label: 'Permanent address', tab: 'address', required: false },
    { key: 'pan', label: 'PAN number', tab: 'personal', required: false, needs: 'identity' },
    { key: 'aadhaar', label: 'Aadhaar number', tab: 'personal', required: false, needs: 'identity' },
    { key: 'aadhaarDocument', label: 'Aadhaar card', tab: 'documents', required: true, needs: 'identity' },
    { key: 'panDocument', label: 'PAN card', tab: 'documents', required: true, needs: 'identity' },
    { key: 'educationDocument', label: 'Education certificate', tab: 'documents', required: false, needs: 'identity' },
  ],
  tenant_admin: [FULL_NAME, { key: 'jobTitle', label: 'Job title', tab: 'personal', required: true }, PHONE, PHOTO],
  super_admin: [FULL_NAME, PHONE, PHOTO],
};

export interface Abilities {
  identity: boolean;
}

export function profileCompletion(role: string, profile: Record<string, any> | null, can: Abilities = { identity: false }) {
  const fields = (COMPLETION_FIELDS[role] || []).filter((f) => !f.needs || can[f.needs]);
  const items = fields.map(({ needs: _needs, ...f }) => ({ ...f, done: Boolean(profile?.[f.key]) }));
  const done = items.filter((i) => i.done).length;
  return { percent: items.length ? Math.round((done / items.length) * 100) : 100, items };
}

/** Share of the month's working days, rounded up: 21 of 22 is 96%. */
export const attendancePercent = (days: number, weekdays: number) => (weekdays ? Math.min(100, Math.ceil((days / weekdays) * 100)) : 0);

/** "ABCDE0012F" -> "ABCXXXX12X" */
export const maskPan = (pan: string) => `${pan.slice(0, 3)}XXXX${pan.slice(7, 9)}X`;
export const maskAadhaar = (aadhaar: string) => `XXXX XXXX ${aadhaar.slice(-4)}`;

/** Weekdays (Mon-Fri) from the 1st of the month up to and including `now`. Holidays are not known yet. */
export function weekdaysSoFar(now = new Date()): number {
  let days = 0;
  for (let d = 1; d <= now.getUTCDate(); d++) {
    const weekday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), d)).getUTCDay();
    if (weekday !== 0 && weekday !== 6) days++;
  }
  return days;
}

/** Different calendar days with a working attendance entry. */
export function attendedDays(logs: { checkIn: Date; status: string }[]): number {
  const worked = logs.filter((l) => !['absent', 'leave'].includes(l.status));
  return new Set(worked.map((l) => l.checkIn.toISOString().slice(0, 10))).size;
}

export interface Holiday {
  name: string;
  date: string;
}

/** First holiday today or later, as "Diwali – Oct 20"; null when the company has none left. */
export function nextHoliday(stored: unknown, now = new Date()): string | null {
  const today = now.toISOString().slice(0, 10);
  const next = ((stored as Holiday[]) || []).filter((h) => h.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return null;
  const day = new Date(`${next.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `${next.name} – ${day}`;
}

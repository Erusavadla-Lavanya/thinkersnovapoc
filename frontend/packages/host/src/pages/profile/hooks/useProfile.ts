import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../utils/api';
import type { Person, ProfileData } from '../types';

export const PROFILE_EVENT = 'hrms:profile-loaded';

/** A super admin gets the employee record linked to their account; without one, their plain admin profile. */
// Always the signed-in account's own profile: a super admin gets the platform admin profile, never the linked employee's.
export const loadMyProfile = (): Promise<ProfileData> => apiRequest('/profile/me');

/** Loads and saves the signed-in user's profile, or an employee's profile when an admin opens it. */
export function useProfile(employeeId?: string) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [colleagues, setColleagues] = useState<Person[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError('');
    (employeeId ? apiRequest(`/profile/employees/${employeeId}`) : loadMyProfile())
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(err.message));
    // Only an admin picks a reporting manager, so only then load the directory.
    if (employeeId) {
      apiRequest('/employees')
        .then((list: (Person & { tenantId: string })[]) => {
          const company = list.find((e) => e.id === employeeId)?.tenantId;
          if (!cancelled) setColleagues(list.filter((e) => e.id !== employeeId && e.tenantId === company));
        })
        .catch(() => undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  const save = useCallback(
    async (changes: Record<string, unknown>) => {
      const options = { method: 'PATCH', body: JSON.stringify(changes) };
      if (employeeId) {
        setData(await apiRequest(`/profile/employees/${employeeId}`, options));
        return;
      }
      const saved = await apiRequest('/profile/me', options);
      setData(saved);
      // The header and sidebar show the same name and photo.
      window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: saved }));
    },
    [employeeId],
  );

  return { data, colleagues, error, save };
}

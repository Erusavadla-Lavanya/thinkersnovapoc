import { useEffect, useState } from 'react';
import { loadMyProfile, PROFILE_EVENT } from '../../pages/profile/hooks/useProfile';
import { displayNameFor, ROLE_LABELS } from './navigation';

export interface Identity {
  name: string;
  subtitle: string;
  photo?: string | null;
}

/** Name, job title and photo for the header and sidebar; follows changes made on My Profile. */
export function useIdentity(user: any): Identity {
  const [profile, setProfile] = useState<any>(null);
  const id = user?.id || user?.email;

  useEffect(() => {
    setProfile(null);
    if (!id) return undefined;
    let cancelled = false;
    loadMyProfile()
      .then((data) => !cancelled && setProfile(data))
      .catch(() => undefined); // the email-based name is shown instead
    const update = (e: Event) => setProfile((e as CustomEvent).detail);
    window.addEventListener(PROFILE_EVENT, update);
    return () => {
      cancelled = true;
      window.removeEventListener(PROFILE_EVENT, update);
    };
  }, [id]);

  const employee = profile?.employee;
  return {
    name: (employee ? `${employee.firstName} ${employee.lastName}`.trim() : profile?.profile?.fullName) || displayNameFor(user?.email) || user?.email || '',
    // A super admin is shown by role, even when linked to an employee record.
    subtitle: (user?.role === 'super_admin' && ROLE_LABELS.super_admin) || employee?.designation || profile?.profile?.jobTitle || ROLE_LABELS[user?.role] || user?.role || '',
    photo: profile?.profile?.photo,
  };
}

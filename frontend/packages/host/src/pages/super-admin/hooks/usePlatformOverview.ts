import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../utils/api';

export interface PlatformOverview {
  totals: {
    companies: number;
    activeCompanies: number;
    suspendedCompanies: number;
    pendingApprovals: number;
    employees: number;
    users: number;
    usersByRole: Record<string, number>;
  };
  pendingCompanies: { id: string; name: string; domain: string; createdAt: string }[];
  moduleUsage: { module: string; companies: number }[];
  plans: { plan: string; companies: number; estimated: number }[];
  companiesPerMonth: { month: string; label: string; count: number }[];
  recentCompanies: { id: string; name: string; domain: string; state: string; employees: number; createdAt: string }[];
  recentSignups: { email: string; role: string; company: string | null; createdAt: string; lastLoginAt: string | null }[];
}

/** Loads GET /auth/platform/overview (super admin only). */
export function usePlatformOverview() {
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // Result of GET /health (database reachable), shown in the hero.
  const [online, setOnline] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    apiRequest('/health')
      .then((h: any) => setOnline(h?.status === 'ok'))
      .catch(() => setOnline(false));
    try {
      setData(await apiRequest('/auth/platform/overview'));
    } catch (err: any) {
      setError(err?.message || 'Could not load the platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, online, reload: load };
}

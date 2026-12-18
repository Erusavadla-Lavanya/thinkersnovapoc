import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../utils/api';

export interface Policy {
  workdayEnd: string;
  leaveAllowances: Record<'casual' | 'sick' | 'annual' | 'optional', number>;
  holidays: { name: string; date: string }[];
}

/** Working hours, leave days and holidays of the company. */
export function useWorkplace({ setSuccess, setError }: { setSuccess: (v: string) => void; setError: (v: string) => void }) {
  const [policy, setPolicy] = useState<Policy | null>(null);

  const attempt = useCallback(async (action: () => Promise<void>, message = '') => {
    setError('');
    setSuccess('');
    try {
      await action();
      if (message) setSuccess(message);
      return true;
    } catch (err: any) {
      setError(err.message || 'Could not save');
      return false;
    }
  }, [setError, setSuccess]);

  useEffect(() => {
    void attempt(async () => {
      setPolicy(await apiRequest('/company/policy'));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePolicy = (next: Policy) => attempt(async () => {
    setPolicy(await apiRequest('/company/policy', { method: 'PATCH', body: JSON.stringify(next) }));
  }, 'Saved. Employees see the change the next time they open their dashboard.');
  return { policy, savePolicy };
}

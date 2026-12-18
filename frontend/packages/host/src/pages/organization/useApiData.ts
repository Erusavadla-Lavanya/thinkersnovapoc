import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../utils/api';

/** Loads one GET endpoint; `reload` fetches it again after a change. */
export function useApiData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData(await apiRequest(path));
      setError('');
    } catch (err: any) {
      setError(err.message || 'Could not load the data');
    }
  }, [path]);
  useEffect(() => void reload(), [reload]);

  return { data, error, reload };
}

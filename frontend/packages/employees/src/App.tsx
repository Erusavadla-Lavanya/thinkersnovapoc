import { useEffect, useState } from 'react';
import './styles.css';
import { apiGet } from './api';

type Employee = { id: string; employeeCode: string; firstName: string; lastName: string; department?: string | null; designation?: string | null };

export default function App() {
  const [staff, setStaff] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<Employee[]>('/employees')
      .then(setStaff)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">Employees remote</p>
      <h2 className="text-3xl font-bold">Employee directory</h2>
      <div className="mt-5 divide-y rounded-lg border">
        {loading && <p className="p-4 text-sm text-slate-500">Loading employees…</p>}
        {error && <p className="p-4 text-sm text-rose-600">{error}</p>}
        {!loading && !error && staff.length === 0 && <p className="p-4 text-sm text-slate-500">No employees yet.</p>}
        {staff.map((e) => (
          <div className="flex items-center justify-between p-4" key={e.id}>
            <div>
              <span className="font-medium">{e.firstName} {e.lastName}</span>
              {(e.designation || e.department) && (
                <p className="text-sm text-slate-500">{[e.designation, e.department].filter(Boolean).join(' · ')}</p>
              )}
            </div>
            <span className="text-sm text-slate-500">{e.employeeCode}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

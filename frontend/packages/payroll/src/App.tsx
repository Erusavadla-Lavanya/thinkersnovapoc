import { useEffect, useState } from 'react';
import './styles.css';
import { apiGet } from './api';

type Payroll = { id: string; period: string; netAmount: number; status: string };

const inr = (n: number) => `₹ ${n.toLocaleString('en-IN')}`;
const month = (d: string) => new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

export default function App() {
  const [records, setRecords] = useState<Payroll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<Payroll[]>('/payroll')
      .then(setRecords)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  // Latest pay period in the database and its total net pay.
  const latest = records.reduce<string | null>((max, r) => (!max || r.period > max ? r.period : max), null);
  const latestRecords = latest ? records.filter((r) => r.period === latest) : [];
  const total = latestRecords.reduce((sum, r) => sum + r.netAmount, 0);
  const pending = records.filter((r) => r.status !== 'paid').length;

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">Payroll remote</p>
      <h2 className="text-3xl font-bold">Payroll overview</h2>
      {loading && <p className="mt-5 text-sm text-slate-500">Loading payroll…</p>}
      {error && <p className="mt-5 text-sm text-rose-600">{error}</p>}
      {!loading && !error && records.length === 0 && <p className="mt-5 text-sm text-slate-500">No payroll records yet.</p>}
      {!loading && !error && records.length > 0 && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-emerald-50 p-5">
            <p className="text-sm text-emerald-700">Current payroll ({month(latest!)})</p>
            <p className="mt-1 text-2xl font-bold">{inr(total)}</p>
          </div>
          <div className="rounded-lg bg-amber-50 p-5">
            <p className="text-sm text-amber-700">Records not yet paid</p>
            <p className="mt-1 text-2xl font-bold">{pending}</p>
          </div>
        </div>
      )}
    </div>
  );
}

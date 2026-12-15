import { useEffect, useState } from 'react';
import { apiGet } from './api';

type Attendance = { id: string; checkIn: string; checkOut?: string | null; status: string };

const time = (d: string) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

export default function App() {
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiGet<Attendance[]>('/attendance')
      .then(setRecords)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const today = new Date();
  // Backend returns newest first; employees only get their own records.
  const latestToday = records.find((r) => new Date(r.checkIn).toDateString() === today.toDateString());

  return (
    <div>
      <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-blue-600">Attendance remote</p>
      <h2 className="text-3xl font-bold">Today’s attendance</h2>
      <div className="mt-5 flex items-center justify-between rounded-lg border border-slate-200 p-5">
        <div>
          <p className="font-semibold">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <p className="text-sm text-slate-500">
            {loading ? 'Loading attendance…'
              : error ? <span className="text-rose-600">{error}</span>
              : !latestToday ? 'You have not checked in today'
              : latestToday.checkOut ? `Checked out at ${time(latestToday.checkOut)}`
              : 'You are checked in'}
          </p>
        </div>
        {latestToday && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">{time(latestToday.checkIn)}</span>
        )}
      </div>
    </div>
  );
}

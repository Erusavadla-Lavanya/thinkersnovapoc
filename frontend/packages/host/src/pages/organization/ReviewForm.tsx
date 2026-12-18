import { useState } from 'react';
import { Banner } from '../../components/ui';
import { fullName } from '../../components/layout/useEmployeeOverview';
import { apiRequest } from '../../utils/api';
import type { StaffMember } from './types';

const number = (text: string) => (text === '' ? null : Number(text));

/** Review score and learning progress of one employee. */
export default function ReviewForm({ person, onClose, onSaved }: { person: StaffMember; onClose: () => void; onSaved: () => Promise<void> }) {
  const [score, setScore] = useState(String(person.performanceScore ?? ''));
  const [learning, setLearning] = useState(String(person.learningProgress ?? ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/profile/employees/${person.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ performanceScore: number(score), learningProgress: number(learning) }),
      });
      await onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="hrms-card space-y-3 p-5">
      <h3 className="text-[14.5px] font-bold text-slate-900">Review {fullName(person)}</h3>
      {error && <Banner kind="error">{error}</Banner>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-[12px] font-semibold text-slate-700">
          Performance score (0–5)
          <input autoFocus type="number" min={0} max={5} step={0.1} className="hrms-input mt-1.5 !py-2" value={score} onChange={(e) => setScore(e.target.value)} />
        </label>
        <label className="text-[12px] font-semibold text-slate-700">
          Learning progress (%)
          <input type="number" min={0} max={100} className="hrms-input mt-1.5 !py-2" value={learning} onChange={(e) => setLearning(e.target.value)} />
        </label>
        <button type="submit" disabled={busy} className="hrms-btn-primary !py-2">{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onClose} className="hrms-btn-secondary">Cancel</button>
      </div>
    </form>
  );
}

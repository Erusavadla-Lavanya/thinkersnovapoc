import { useState } from 'react';
import { Bell, Eye, EyeOff, File, Lock, Shield, SquarePen } from 'lucide-react';
import { Banner, Pill } from '../../components/ui';
import { apiRequest, ownRequest } from '../../utils/api';
import type { SaveProfile } from './types';

type NumberKey = 'pan' | 'aadhaar';
const NUMBERS = [['pan', 'PAN number', File, 'ABCDE1234F'], ['aadhaar', 'Aadhaar number', Shield, '1234 5678 9012']] as const;

interface Props {
  pan?: string;
  aadhaar?: string;
  /** Set when a company admin looks at an employee. */
  employeeId?: string;
  /** False when the server has no encryption key, so nothing can be stored. */
  enabled: boolean;
  save: SaveProfile;
}

/** PAN and Aadhaar: masked, shown in full only on request. The server logs every reveal. */
export default function SensitiveCard({ pan, aadhaar, employeeId, enabled, save }: Props) {
  const masked: Record<NumberKey, string | undefined> = { pan, aadhaar };
  const [shown, setShown] = useState<Partial<Record<NumberKey, string>>>({});
  const [draft, setDraft] = useState<Record<NumberKey, string> | null>(null);
  const [error, setError] = useState('');

  const attempt = async (action: () => Promise<void>) => {
    setError('');
    try {
      await action();
    } catch (err: any) {
      setError(err.message);
    }
  };
  const toggle = (key: NumberKey) => void attempt(async () => {
    if (shown[key]) return setShown({ ...shown, [key]: undefined });
    const { value } = await (employeeId ? apiRequest : ownRequest)(`/profile/${employeeId ? `employees/${employeeId}` : 'me'}/identity/reveal`, { method: 'POST', body: JSON.stringify({ field: key }) });
    return setShown({ ...shown, [key]: key === 'aadhaar' ? value.replace(/(\d{4})(?=\d)/g, '$1 ') : value });
  });
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    void attempt(async () => {
      // An empty field keeps the stored number.
      const changes = Object.fromEntries(Object.entries(draft || {}).filter(([, value]) => value.trim()));
      if (Object.keys(changes).length) await save(changes);
      setDraft(null);
      setShown({});
    });
  };

  return (
    <form onSubmit={submit} className="hrms-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-[#fffaf0] px-[18px] py-[13px]">
        <div className="flex items-center gap-3">
          <span className="hrms-icon-tile !h-[29px] !w-[29px] !rounded-[9px] bg-amber-500 text-white"><Shield size={14} /></span>
          <div>
            <h3 className="text-[13.5px] font-bold leading-5 text-slate-900">Sensitive Information</h3>
            <p className="text-[10px] leading-4 text-amber-700">{enabled ? 'Encrypted · Restricted access' : 'Restricted access'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Pill tone="amber"><Lock size={10} /> HR &amp; Admin only</Pill>
          {enabled && !draft && <button type="button" onClick={() => setDraft({ pan: '', aadhaar: '' })} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/5 px-2.5 py-1.5 text-[11.5px] font-medium text-primary hover:bg-primary/20"><SquarePen size={12} /> Edit</button>}
          {draft && <><button type="button" onClick={() => setDraft(null)} className="hrms-btn-secondary">Cancel</button><button type="submit" className="hrms-btn-primary !py-2">Save</button></>}
        </div>
      </div>
      <div className="space-y-4 p-[18px]">
        {error && <Banner kind="error">{error}</Banner>}
        <div className="grid gap-3 sm:grid-cols-2">
          {NUMBERS.map(([key, label, Icon, example]) => (
            <div key={key} className="rounded-[10px] border border-[var(--border)] bg-[#f6f9fc] px-[13px] py-3">
              <div className="flex h-[18px] items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                <Icon size={15} strokeWidth={1.7} /> {label}
                {masked[key] && !draft && (
                  <button type="button" onClick={() => toggle(key)} aria-label={`${shown[key] ? 'Hide' : 'Show'} ${label}`} className="ml-auto rounded-md border border-[var(--border)] bg-slate-50 p-1 text-slate-400 hover:text-primary">{shown[key] ? <EyeOff size={10} /> : <Eye size={10} />}</button>
                )}
              </div>
              {draft ? (
                <input className="hrms-input mt-1.5 !py-1.5 font-mono" autoComplete="off" aria-label={label} placeholder={masked[key] || example} value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
              ) : (
                <div className={`mt-1.5 text-[12.5px] font-semibold ${shown[key] ? 'text-slate-900' : 'text-slate-300'} ${masked[key] ? 'font-mono tracking-[0.08em]' : ''}`}>{shown[key] || masked[key] || 'Not collected'}</div>
              )}
            </div>
          ))}
        </div>
        <p className="flex items-center gap-2 rounded-[10px] border border-amber-200 bg-amber-50/70 px-3.5 py-[9px] text-[10.5px] text-amber-700">
          <Bell size={13} className="shrink-0 text-amber-500" />
          {enabled
            ? 'These identifiers are encrypted at rest. Revealing or copying them is logged for compliance. Handle with care.'
            : 'These numbers cannot be stored yet: encrypted storage is not set up on the server (DATA_ENCRYPTION_KEY).'}
        </p>
      </div>
    </form>
  );
}

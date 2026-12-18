import { useState } from 'react';
import { Monitor, Plus, SquarePen, Trash2 } from 'lucide-react';
import { Banner, NotSetUp, Panel } from '../../components/ui';
import type { Asset, SaveProfile } from './types';

/** Company items given to the employee. Only the company admin can change the list. */
export default function AssetsTab({ assets, canEdit, save }: { assets: Asset[]; canEdit: boolean; save: SaveProfile }) {
  const [draft, setDraft] = useState<Asset[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (index: number, part: Partial<Asset>) => setDraft((d) => d && d.map((a, i) => (i === index ? { ...a, ...part } : a)));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await save({ assets: (draft || []).map((a) => ({ name: a.name.trim(), serial: a.serial?.trim() || null })) });
      setDraft(null);
    } catch (err: any) {
      setError(err.message || 'Could not save');
    }
    setSaving(false);
  };

  return (
    <Panel
      title="Assigned Assets"
      actions={canEdit && !draft && (
        <button type="button" onClick={() => setDraft(assets.length ? assets : [{ name: '', serial: '' }])} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-[12px] font-semibold text-primary hover:bg-primary/20">
          <SquarePen size={13} /> Edit
        </button>
      )}
    >
      {error && <div className="mb-3"><Banner kind="error">{error}</Banner></div>}
      {draft ? (
        <form onSubmit={submit} className="space-y-3">
          {draft.map((asset, i) => (
            <div key={i} className="flex gap-2">
              <input className="hrms-input !py-2" placeholder="Item, e.g. Dell laptop" aria-label={`Asset ${i + 1} name`} required minLength={2} maxLength={100} value={asset.name} onChange={(e) => change(i, { name: e.target.value })} />
              <input className="hrms-input !py-2" placeholder="Serial number (optional)" aria-label={`Asset ${i + 1} serial number`} maxLength={60} value={asset.serial || ''} onChange={(e) => change(i, { serial: e.target.value })} />
              <button type="button" onClick={() => setDraft(draft.filter((_, n) => n !== i))} aria-label={`Remove asset ${i + 1}`} className="rounded-lg px-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={draft.length >= 30} onClick={() => setDraft([...draft, { name: '', serial: '' }])} className="hrms-btn-secondary"><Plus size={14} /> Add item</button>
            <button type="button" onClick={() => setDraft(null)} disabled={saving} className="hrms-btn-secondary ml-auto">Cancel</button>
            <button type="submit" disabled={saving} className="hrms-btn-primary !py-2">{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      ) : assets.length === 0 ? (
        <NotSetUp icon={Monitor} title="No assets assigned">{canEdit ? 'Use Edit to add a laptop, phone or other company item.' : 'Company items given to you will be listed here by your company admin.'}</NotSetUp>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {assets.map((asset, i) => (
            <div key={i} className="flex items-center gap-3 rounded-[10px] border border-[var(--border)] bg-slate-50/80 px-3 py-3">
              <span className="hrms-icon-tile shrink-0 bg-violet-50 text-violet-600"><Monitor size={15} /></span>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-slate-900">{asset.name}</div>
                <div className="truncate font-mono text-[11px] text-slate-400">{asset.serial || 'No serial number'}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

import { useState } from 'react';
import { SquarePen, type LucideIcon } from 'lucide-react';
import { Banner } from '../../components/ui';
import FieldGrid, { type FieldGroup } from './FieldGrid';

interface Props {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  iconTone?: string;
  /** Tinted header band with a solid icon tile (design: "Personal Information"). */
  tinted?: boolean;
  groups: FieldGroup[];
  values: Record<string, any>;
  /** Receives only the editable fields; empty ones arrive as null. Leave out for a read-only card. */
  onSave?: (values: Record<string, string | null>) => Promise<void>;
  startEditing?: boolean;
  /** Checkbox above the fields that saves on click (design: "Same as Current Address"). */
  toggle?: { label: string; checked: boolean; disabled?: boolean; run: (checked: boolean) => Promise<void> };
  /** Shown instead of the fields while not editing. */
  collapsedText?: string;
  /** Extra buttons beside Edit. */
  actions?: React.ReactNode;
  /** Shown under the fields while not editing. */
  footer?: React.ReactNode;
}

export default function SectionCard(props: Props) {
  const { title, subtitle, icon: Icon, iconTone = 'bg-blue-50 text-blue-600', tinted, groups, values } = props;
  const { onSave, startEditing = false, toggle, collapsedText, actions, footer } = props;
  const editable = groups.flatMap((g) => g.fields).filter((f) => !f.locked);
  const toDraft = () =>
    Object.fromEntries(
      editable.map((f) => [f.key, f.type === 'date' ? String(values[f.key] || '').slice(0, 10) : String(values[f.key] ?? '')]),
    );
  const canEdit = Boolean(onSave) && editable.length > 0;
  const [editing, setEditing] = useState(canEdit && startEditing);
  const [draft, setDraft] = useState<Record<string, string>>(toDraft);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const open = () => {
    setDraft(toDraft());
    setError('');
    setEditing(true);
  };

  const run = async (action: () => Promise<void>) => {
    setSaving(true);
    setError('');
    try {
      await action();
      setEditing(false);
    } catch (err: any) {
      setError(err.message || 'Could not save');
    }
    setSaving(false);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (onSave) void run(() => onSave(Object.fromEntries(editable.map((f) => [f.key, draft[f.key].trim() || null]))));
  };

  return (
    <form onSubmit={submit} className="hrms-card overflow-hidden">
      <div className={`flex flex-wrap items-center justify-between gap-3 px-[22px] ${tinted ? 'border-b border-[var(--border)] bg-gradient-to-b from-blue-50 to-blue-50/40 py-[17px]' : 'pt-5'}`}>
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className={`hrms-icon-tile shrink-0 ${tinted ? 'bg-primary text-white' : `!h-7 !w-7 !rounded-lg ${iconTone}`}`}><Icon size={tinted ? 16 : 14} /></span>
          )}
          <div className="min-w-0">
            <h3 className="text-[14.5px] font-semibold leading-5 text-slate-900">{title}</h3>
            {subtitle && <p className="text-[10px] leading-4 text-slate-400">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!editing && actions}
          {canEdit && !editing && (
            <button type="button" onClick={open} className="inline-flex items-center gap-1.5 rounded-lg bg-primary/5 px-2.5 py-1.5 text-[11.5px] font-medium text-primary hover:bg-primary/20">
              <SquarePen size={13} /> Edit
            </button>
          )}
          {editing && (
            <>
              <button type="button" onClick={() => setEditing(false)} className="hrms-btn-secondary" disabled={saving}>Cancel</button>
              <button type="submit" className="hrms-btn-primary !py-2" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </>
          )}
        </div>
      </div>

      <div className="px-[22px] pb-[22px] pt-[18px]">
        {error && <div className="mb-4"><Banner kind="error">{error}</Banner></div>}
        {toggle && !editing && (
          <label className="mb-4 flex w-fit items-center gap-2 text-[13px] text-slate-600">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--primary)]"
              checked={toggle.checked}
              disabled={saving || toggle.disabled}
              onChange={(e) => {
                const { checked } = e.target;
                void run(() => toggle.run(checked));
              }}
            />
            {toggle.label}
          </label>
        )}
        {collapsedText && !editing ? (
          <p className="text-[13px] text-slate-400">{collapsedText}</p>
        ) : (
          groups.map((group, index) => (
            <div key={group.title || index} className={index > 0 ? 'mt-[22px] border-t border-[var(--border)] pt-[22px]' : ''}>
              {group.title && <h4 className="mb-2.5 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">{group.title}</h4>}
              <FieldGrid
                idPrefix={title}
                group={group}
                values={values}
                editing={editing}
                draft={draft}
                onChange={(key, value) => setDraft((d) => ({ ...d, [key]: value }))}
              />
            </div>
          ))
        )}
        {!editing && footer}
      </div>
    </form>
  );
}

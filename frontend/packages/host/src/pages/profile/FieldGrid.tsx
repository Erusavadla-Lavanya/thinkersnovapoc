import { Lock, type LucideIcon } from 'lucide-react';
import { formatDate } from './types';

export interface Field {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'date' | 'select' | 'number';
  /** Limits for a number field. */
  min?: number;
  max?: number;
  step?: number;
  options?: (string | { value: string; label: string })[];
  required?: boolean;
  /** Shown but not editable for this viewer. */
  locked?: boolean;
  /** Only shown while editing (the card displays the value in its own way). */
  editOnly?: boolean;
  /** Used by the 'rows' layout. */
  icon?: LucideIcon;
  iconTone?: string;
  /** ID-style text. */
  mono?: boolean;
  /** "14 Mar 1994" instead of "14 March 1994". */
  shortDate?: boolean;
}

export interface FieldGroup {
  title?: string;
  /** plain: label over value. boxes: each field in its own box. rows: full-width rows with an icon. */
  layout?: 'plain' | 'boxes' | 'rows';
  columns?: 2 | 3;
  fields: Field[];
}

const option = (o: string | { value: string; label: string }) => (typeof o === 'string' ? { value: o, label: o } : o);

function display(field: Field, value: any): string {
  if (!value) return '';
  if (field.type === 'date') return formatDate(value, { day: 'numeric', month: field.shortDate ? 'short' : 'long', year: 'numeric' });
  if (field.type === 'select') return (field.options || []).map(option).find((o) => o.value === value)?.label || String(value);
  return String(value);
}

interface Props {
  /** Prefix for input ids, unique per card. */
  idPrefix: string;
  group: FieldGroup;
  values: Record<string, any>;
  editing: boolean;
  draft: Record<string, string>;
  onChange: (key: string, value: string) => void;
}

const BOX = 'rounded-[10px] border border-[var(--border)] bg-[#f6f9fc] px-[14px] py-[10px]';

/** Shows one group of fields, or the inputs for it while the card is being edited. */
export default function FieldGrid({ idPrefix, group, values, editing, draft, onChange }: Props) {
  const layout = group.layout || 'plain';
  const fields = group.fields.filter((f) => editing || !f.editOnly);

  const control = (field: Field) => {
    const common = {
      id: `${idPrefix}-${field.key}`,
      className: 'hrms-input !py-2',
      required: field.required,
      value: draft[field.key] ?? '',
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange(field.key, e.target.value),
    };
    if (field.type !== 'select') return <input type={field.type || 'text'} min={field.min} max={field.max} step={field.step} {...common} />;
    return (
      <select {...common}>
        <option value="">Select</option>
        {(field.options || []).map(option).map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    );
  };

  const asRows = layout === 'rows' && !editing;
  return (
    <div className={asRows ? 'space-y-2.5' : `grid sm:grid-cols-2 ${group.columns === 2 ? '' : 'xl:grid-cols-3'} ${layout === 'plain' ? 'gap-x-6 gap-y-[15px]' : 'gap-3'}`}>
      {fields.map((field) => {
        const value = display(field, values[field.key]);
        const input = editing && !field.locked;
        const Icon = field.icon;
        return (
          <div key={field.key} className={`min-w-0 ${layout !== 'plain' && !input ? BOX : ''} ${asRows ? 'flex items-center gap-4' : ''}`}>
            {asRows && Icon && (
              <span className={`hrms-icon-tile !h-8 !w-8 shrink-0 ${field.iconTone || 'bg-blue-50 text-blue-600'}`}><Icon size={14} /></span>
            )}
            <div className="min-w-0 flex-1">
              <label
                htmlFor={input ? `${idPrefix}-${field.key}` : undefined}
                className="mb-1 flex items-center gap-1 text-[9.5px] font-medium uppercase leading-[14px] tracking-[0.08em] text-slate-400"
              >
                {field.label}
                {input && field.required && <span className="text-rose-500">*</span>}
                {editing && field.locked && <Lock size={10} aria-label="Managed by your company" />}
              </label>
              {input ? control(field) : (
                <div className={`break-words text-[13px] font-semibold ${!value ? 'text-slate-300' : field.mono ? 'font-mono text-primary' : 'text-slate-900'}`}>
                  {value || 'Not provided'}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

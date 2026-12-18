import { useState } from 'react';
import { Copy, MapPin } from 'lucide-react';
import SectionCard from './SectionCard';
import { addressGroups } from './fields';
import type { SaveProfile } from './types';

const ORDER = ['line1', 'line2', 'landmark', 'city', 'state', 'postalCode', 'country'];

export default function AddressTab({ profile, save, startEditing }: { profile: Record<string, any> | null; save: SaveProfile; startEditing: boolean }) {
  const [copied, setCopied] = useState(false);
  const current = profile?.currentAddress;
  const same = Boolean(profile?.permanentSameAsCurrent);
  const text = current ? ORDER.map((key) => current[key]).filter(Boolean).join(', ') : '';

  const area = String(current?.line1 || '').split(',').pop()?.trim();

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-3">
      <SectionCard
        title="Current Address"
        icon={MapPin}
        iconTone="bg-orange-50 text-orange-500"
        groups={addressGroups}
        values={current || {}}
        onSave={(v) => save({ currentAddress: v })}
        startEditing={startEditing}
        actions={text && (
          <button type="button" onClick={() => void copy()} className="hrms-btn-secondary !bg-slate-50 !px-2.5 !py-1.5 !text-[12px] !font-medium !text-slate-500"><Copy size={12} /> {copied ? 'Copied' : 'Copy'}</button>
        )}
        footer={text && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`}
            title="Open in Google Maps"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex h-[102px] flex-col items-center justify-center gap-2 rounded-[10px] border border-primary/20 bg-primary/5 text-[11px] text-slate-400 transition hover:bg-primary/10"
          >
            <MapPin size={24} className="text-slate-400" />
            Map preview – {area}, {current.city}
          </a>
        )}
      />
      <SectionCard
        title="Permanent Address"
        icon={MapPin}
        iconTone="bg-fuchsia-50 text-fuchsia-500"
        groups={addressGroups}
        values={(same ? current : profile?.permanentAddress) || {}}
        onSave={(v) => save({ permanentAddress: v, permanentSameAsCurrent: false })}
        toggle={{ label: 'Same as Current Address', checked: same, disabled: !current, run: (checked) => save({ permanentSameAsCurrent: checked }) }}
        collapsedText={same ? 'Showing current address' : undefined}
      />
    </div>
  );
}

import { useRef, useState } from 'react';
import { Camera, Download, MapPin, SquarePen } from 'lucide-react';
import { Pill } from '../../components/ui';
import { Avatar } from '../../components/ui/Avatar';
import { ROLE_LABELS } from '../../components/layout/navigation';
import { formatDate, fullName, type ProfileData, type SaveProfile } from './types';
import { QrCode } from './IdCard';
import { resizePhoto } from './photo';

/** Facts under the name; each role has its own list. */
function cardRows(data: ProfileData): [string, React.ReactNode][] {
  const { profile, employee, company, account } = data;
  if (employee) {
    return [
      ['Department', employee.department],
      ['Designation', employee.designation],
      ['Manager', profile?.manager && fullName(profile.manager)],
      ['Office', profile?.officeLocation],
      ['Work Mode', profile?.workMode],
      ['Joined', formatDate(employee.joinedAt)],
      ['Emp. Type', profile?.employmentType],
    ];
  }
  if (data.role === 'tenant_admin') {
    return [
      ['Company', company?.name],
      ['Domain', company?.domain],
      ['Plan', company?.plan && <span className="capitalize">{company.plan}</span>],
      ['Admin since', formatDate(account.createdAt)],
    ];
  }
  return [
    ['Scope', 'All companies'],
    ['Admin since', formatDate(account.createdAt)],
    ['Last sign-in', formatDate(account.lastLoginAt)],
  ];
}

interface Props {
  data: ProfileData;
  name: string;
  /** True on "My Profile", false when an admin looks at an employee. */
  own: boolean;
  /** Shown under the name instead of the job title (a super admin's own profile). */
  roleLabel?: string;
  save: SaveProfile;
  onEdit: () => void;
  onIdCard: () => void;
  onChecklist: () => void;
}

export default function ProfileCard({ data, name, own, roleLabel, save, onEdit, onIdCard, onChecklist }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { profile, completion, employee } = data;
  const address = profile?.currentAddress;
  const missing = completion.items.filter((i) => !i.done).length;

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      await save({ photo: await resizePhoto(file) });
    } catch (err: any) {
      setError(err.message || 'Could not upload the photo');
    }
    setBusy(false);
    if (input.current) input.current.value = '';
  };

  return (
    <div className="hrms-card overflow-hidden">
      <div className="hrms-hero relative h-[72px] overflow-hidden">
        <span className="absolute right-3 top-3 z-10 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1 text-[9.5px] font-medium text-white">
          {own ? 'My Profile' : 'Employee'}
        </span>
      </div>
      <div className="px-4 pb-4">
        <div className="relative -mt-9 flex items-end justify-between">
          <div className="relative h-[68px] w-[68px]">
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              className="group relative block h-full w-full overflow-hidden rounded-[14px] border-[3px] border-white shadow-md"
              aria-label="Change profile photo"
              title="Change profile photo"
            >
              <Avatar src={profile?.photo} name={name} className="h-full w-full text-[22px]" />
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"><Camera size={18} /></span>
            </button>
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
          </div>
          <Pill tone="green"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active</Pill>
        </div>
        {error && <p role="alert" className="mt-2 text-[12px] text-rose-600">{error}</p>}

        <h3 className="mt-2.5 break-words text-[16.5px] leading-6 font-bold text-slate-900">{name}</h3>
        <p className="text-[12px] text-slate-500">{roleLabel || employee?.designation || profile?.jobTitle || ROLE_LABELS[data.role]}</p>
        <p className="mt-0.5 break-words font-mono text-[11px] text-slate-400">{employee?.employeeCode || data.account.email}</p>

        <div className="mt-3 space-y-[3px]">
          {cardRows(data).map(([label, value]) => (
            <div key={label} className="flex items-start justify-between gap-3 text-[11px] leading-[18px]">
              <span className="shrink-0 text-slate-400">{label}</span>
              <span className={`min-w-0 break-words text-right font-medium ${value ? 'text-slate-900' : 'text-slate-300'}`}>{value || 'Not set'}</span>
            </div>
          ))}
          {address && <p className="flex items-center gap-1.5 !mt-2 text-[11px] text-slate-500"><MapPin size={11} /> {address.city}, {address.state}</p>}
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-[11px]">
            <span className="text-slate-500">Profile completion</span>
            <span className="font-bold text-primary">{completion.percent}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60" style={{ width: `${completion.percent}%` }} />
          </div>
          {missing === 0 ? (
            <p className="mt-1.5 text-[11px] text-slate-400">All done</p>
          ) : own ? (
            <button type="button" onClick={onChecklist} className="mt-1 text-[9.5px] text-slate-400 underline-offset-2 hover:text-primary hover:underline">
              {missing} field{missing > 1 ? 's' : ''} remaining
            </button>
          ) : (
            <p className="mt-1.5 text-[11px] text-slate-400">{missing} field{missing > 1 ? 's' : ''} remaining</p>
          )}
        </div>

        <div className={`mt-3.5 grid gap-2 ${employee ? 'grid-cols-2' : ''}`}>
          <button type="button" onClick={onEdit} className="hrms-btn-primary !rounded-[9px] !px-2 !py-[6px] !text-[11.5px] !shadow-none"><SquarePen size={13} /> Edit Profile</button>
          {employee && <button type="button" onClick={onIdCard} className="hrms-btn-secondary !rounded-[9px] !px-2 !py-[5px] !text-[11.5px]"><Download size={13} /> ID Card</button>}
        </div>

        {employee && (
          <div className="mt-3 flex items-center gap-3 rounded-[10px] border border-[var(--border)] bg-slate-50 p-2.5">
            <span className="rounded-lg border border-[var(--border)] bg-white"><QrCode text={employee.employeeCode} size={44} /></span>
            <div>
              <div className="text-[10.5px] font-semibold text-slate-900">Employee QR Badge</div>
              <div className="text-[9.5px] text-slate-400">Scan for quick access</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

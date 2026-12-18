import { Printer } from 'lucide-react';
import { Avatar } from '../../components/ui/Avatar';
import ProfileDialog from './ProfileDialog';
import { qrMatrix } from './qr';
import type { ProfileData } from './types';

/** Scannable code holding the employee ID. */
export function QrCode({ text, size }: { text: string; size: number }) {
  const grid = qrMatrix(text);
  if (!grid) return null;
  const path = grid.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 2} ${y + 2}h1v1h-1z` : ''))).join('');
  return (
    <svg width={size} height={size} viewBox="0 0 29 29" shapeRendering="crispEdges" role="img" aria-label={`QR code for ${text}`}>
      <rect width="29" height="29" fill="#fff" />
      <path d={path} fill="#0f172a" />
    </svg>
  );
}

/** Printable employee ID card. "Save as PDF" in the print window downloads it. */
export default function IdCard({ data, name, onClose }: { data: ProfileData; name: string; onClose: () => void }) {
  const { employee, profile, company } = data;
  if (!employee) return null;
  const rows = [
    ['Employee ID', employee.employeeCode],
    ['Department', employee.department],
    ['Office', profile?.officeLocation],
    ['Blood group', profile?.bloodGroup],
  ].filter(([, value]) => value);

  return (
    <ProfileDialog label="Employee ID Card" onClose={onClose}>
      <div className="print-area mx-auto w-[300px] overflow-hidden rounded-[16px] border border-[var(--border)] bg-white">
        <div className="hrms-hero relative h-[84px] overflow-hidden px-5 pt-4 text-center text-[15px] font-bold text-white">{company?.name}</div>
        <div className="flex flex-col items-center px-5 pb-5 text-center">
          <Avatar src={profile?.photo} name={name} className="relative -mt-9 h-[80px] w-[80px] rounded-[16px] border-4 border-white text-[22px] shadow" />
          <div className="mt-2 text-[17px] font-bold text-slate-900">{name}</div>
          <div className="text-[12.5px] text-slate-500">{employee.designation || 'Employee'}</div>
          <dl className="mt-4 w-full space-y-1.5 text-[12px]">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between"><dt className="text-slate-400">{label}</dt><dd className="font-semibold text-slate-900">{value}</dd></div>
            ))}
          </dl>
          <div className="mt-3"><QrCode text={employee.employeeCode} size={104} /></div>
        </div>
      </div>
      <button type="button" onClick={() => window.print()} className="hrms-btn-primary mt-5 w-full"><Printer size={15} /> Print or save as PDF</button>
    </ProfileDialog>
  );
}

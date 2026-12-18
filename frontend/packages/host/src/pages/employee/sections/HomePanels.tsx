import { BriefcaseBusiness, Calendar, Clock, CloudUpload, DollarSign, Eye, EyeOff, Users, type LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Panel, StatusPill } from '../../../components/ui';

export const money = (n: number) => `₹${Number(n || 0).toLocaleString()}`;
export const MASKED = '••••••';

export interface QuickAction {
  label: string;
  icon: LucideIcon;
  tone: string;
  path: string;
  module?: string;
}

export const EMPLOYEE_ACTIONS: QuickAction[] = [
  { label: 'Apply Leave', icon: Calendar, tone: 'bg-blue-50 text-blue-600', path: '/employee/leave', module: 'leave' },
  { label: 'Log Time', icon: Clock, tone: 'bg-violet-50 text-violet-600', path: '/employee/attendance', module: 'attendance' },
  { label: 'Payslip', icon: DollarSign, tone: 'bg-emerald-50 text-emerald-600', path: '/employee/payroll', module: 'payroll' },
  { label: 'Upload Doc', icon: CloudUpload, tone: 'bg-amber-50 text-amber-600', path: '/employee/documents' },
  { label: 'Raise Request', icon: BriefcaseBusiness, tone: 'bg-cyan-50 text-cyan-600', path: '/ai-assistant' },
  { label: 'View Team', icon: Users, tone: 'bg-pink-50 text-pink-600', path: '/employee/team' },
];

export const LinkButton = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={onClick} className="text-[11.5px] font-medium text-primary hover:opacity-80">{children}</button>
);

/** `fill` stretches the buttons when the panels beside them are taller. */
export function QuickActions({ actions, activeModules, fill }: { actions: QuickAction[]; activeModules: string[]; fill?: boolean }) {
  const navigate = useNavigate();
  return (
    <Panel title="Quick Actions" className={fill ? 'flex flex-col' : ''} bodyClassName={`px-[18px] pb-[18px] pt-3 ${fill ? 'flex-1' : ''}`}>
      <div className={`grid grid-cols-2 gap-2 ${fill ? 'h-full' : ''}`}>
        {actions.filter((a) => !a.module || activeModules.includes(a.module)).map((a) => (
          <button
            key={a.label}
            type="button"
            onClick={() => navigate(a.path)}
            className="flex flex-col items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-white px-3 py-[11px] text-[9.5px] font-semibold text-slate-800 transition hover:border-primary/40 hover:bg-primary/5"
          >
            <span className={`hrms-icon-tile !h-7 !w-7 ${a.tone}`}><a.icon size={15} /></span>
            {a.label}
          </button>
        ))}
      </div>
    </Panel>
  );
}

interface LeaveAllowance {
  label: string;
  used: number;
  total: number;
}
const ALLOWANCE_COLORS = ['var(--primary)', '#7c3aed', '#059669', '#d97706'];

/** Days left per leave type. */
export function LeaveBalance({ rows }: { rows: LeaveAllowance[] }) {
  const navigate = useNavigate();
  return (
    <Panel title="Leave Balance" actions={<LinkButton onClick={() => navigate('/employee/leave')}>Apply →</LinkButton>}>
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-4 sm:grid-cols-4">
        {rows.map(({ label, used, total }, i) => (
          <div key={label}>
            <div className="flex items-center justify-between text-[9.5px] uppercase leading-4 tracking-wider text-slate-400">
              <span>{label}</span>
              <span className="text-[11.5px] font-bold" style={{ color: ALLOWANCE_COLORS[i % 4] }}>{total - used}</span>
            </div>
            <div className="mt-1 h-[5px] rounded-full bg-slate-100">
              <div className="h-full rounded-full" style={{ width: `${total ? Math.min(100, (used / total) * 100) : 0}%`, background: ALLOWANCE_COLORS[i % 4] }} />
            </div>
            <div className="mt-1 text-[9px] text-slate-400">{used}/{total} used</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

interface PayslipsProps {
  /** Newest first. With `payslips`, a row is the total of that many payslips. */
  payrolls: any[];
  path: string;
  showAmounts: boolean;
  onToggle: () => void;
}

export function RecentPayslips({ payrolls, path, showAmounts, onToggle }: PayslipsProps) {
  const navigate = useNavigate();
  return (
    <Panel
      title="Recent Payslips"
      actions={
        <>
          <button type="button" onClick={onToggle} className="hrms-btn-secondary !gap-1.5 !rounded-lg !bg-slate-50 !px-2.5 !py-[3px] !text-[11.5px] !font-medium !text-slate-500">
            {showAmounts ? <EyeOff size={13} /> : <Eye size={13} />}
            {showAmounts ? 'Hide' : 'Show'}
          </button>
          <LinkButton onClick={() => navigate(path)}>View all →</LinkButton>
        </>
      }
      bodyClassName="px-[18px] pb-2.5 pt-2"
    >
      <div className="divide-y divide-slate-100">
        {payrolls.slice(0, 3).map((p: any) => (
          <div key={p.id} className="flex items-center gap-[11px] py-[10px]">
            <span className="hrms-icon-tile !h-[26px] !w-[26px] !rounded-lg bg-emerald-50 text-emerald-600"><DollarSign size={14} /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold leading-[18px] text-slate-900">
                {new Date(p.period).toLocaleString('default', { month: 'long', year: 'numeric' })}
              </div>
              <div className="text-[9.5px] leading-[13px] text-slate-400">
                Gross: {showAmounts ? money(p.grossAmount) : MASKED} · {p.payslips
                  ? `${p.payslips} payslip${p.payslips === 1 ? '' : 's'}`
                  : new Date(p.period).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>
            </div>
            <div className="font-mono text-[13px] font-semibold text-slate-800">{showAmounts ? money(p.netAmount) : MASKED}</div>
            <span className="[&>span]:!border-transparent [&>span]:!text-[10px]"><StatusPill status={p.status} /></span>
          </div>
        ))}
        {payrolls.length === 0 && <div className="py-6 text-center text-[13px] text-slate-400">No payslips generated yet.</div>}
      </div>
    </Panel>
  );
}

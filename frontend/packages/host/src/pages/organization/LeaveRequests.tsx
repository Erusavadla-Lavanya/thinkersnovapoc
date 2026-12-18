import { useNavigate } from 'react-router-dom';
import { Panel } from '../../components/ui';
import { Avatar } from '../../components/ui/Avatar';
import { fullName } from '../../components/layout/useEmployeeOverview';
import { leaveDays, leaveLabel } from '../employee/attendance';
import { LinkButton } from '../employee/sections/HomePanels';
import type { LeaveRequest } from './types';

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const BUTTON = 'rounded-lg px-2.5 py-1 text-[11px] font-semibold';

interface Props {
  requests: LeaveRequest[];
  path: string;
  showCompany: boolean;
  onDecide: (id: string, status: 'approved' | 'rejected') => void;
}

/** Takes the place of "Leave Balance" for admins: the newest requests that wait for a decision. */
export default function LeaveRequests({ requests, path, showCompany, onDecide }: Props) {
  const navigate = useNavigate();
  return (
    <Panel title="Leave Requests" actions={<LinkButton onClick={() => navigate(path)}>View all →</LinkButton>} bodyClassName="px-[18px] pb-2.5 pt-2">
      <div className="divide-y divide-slate-100">
        {requests.map((r) => {
          const name = r.employee ? fullName(r.employee) : 'Unknown Employee';
          return (
            <div key={r.id} className="flex flex-wrap items-center gap-[11px] py-[9px]">
              <Avatar name={name} className="h-[28px] w-[28px] shrink-0 rounded-full text-[10px]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12.5px] font-semibold leading-[18px] text-slate-900">{name}</div>
                <div className="text-[10px] leading-[14px] text-slate-400">
                  {leaveLabel(r.type)} · {day(r.startDate)} – {day(r.endDate)} · {leaveDays(r)} day{leaveDays(r) === 1 ? '' : 's'}
                  {showCompany && r.employee ? ` · ${r.employee.company.name}` : ''}
                </div>
              </div>
              <button type="button" onClick={() => onDecide(r.id, 'approved')} aria-label={`Approve leave of ${name}`} className={`${BUTTON} bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}>Approve</button>
              <button type="button" onClick={() => onDecide(r.id, 'rejected')} aria-label={`Reject leave of ${name}`} className={`${BUTTON} bg-rose-50 text-rose-700 hover:bg-rose-100`}>Reject</button>
            </div>
          );
        })}
        {requests.length === 0 && <div className="py-5 text-center text-[13px] text-slate-400">No leave requests waiting.</div>}
      </div>
    </Panel>
  );
}

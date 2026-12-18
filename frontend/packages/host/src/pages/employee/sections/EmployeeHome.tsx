import { Calendar, DollarSign, File, Monitor } from 'lucide-react';
import { useState } from 'react';
import { HeroBanner, StatCard } from '../../../components/ui';
import type { EmployeeOverview } from '../../../components/layout/useEmployeeOverview';
import ClockButton from '../ClockButton';
import { activeLogOf, hoursLogged, timeOf } from '../attendance';
import { isNew, useCompanyDocuments } from '../hooks/useCompanyDocuments';
import Announcements from './Announcements';
import AttendanceHero from './AttendanceHero';
import { EMPLOYEE_ACTIONS, LeaveBalance, QuickActions, RecentPayslips, money } from './HomePanels';

interface Props {
  overview: EmployeeOverview | null;
  activeModules: string[];
  attendanceLogs: any[];
  payrolls: any[];
  isCheckedIn: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
}

/** Employee dashboard in the layout of the design. `payrolls` arrives newest first. */
export default function EmployeeHome({ overview, activeModules, attendanceLogs, payrolls, ...clock }: Props) {
  const documents = useCompanyDocuments();
  const [showAmounts, setShowAmounts] = useState(false);
  const has = (module: string) => activeModules.includes(module);

  const activeLog = activeLogOf(attendanceLogs);
  const place = overview?.officeLocation || overview?.companyName;
  const lastPayslip = payrolls[0];
  const assets = overview?.assets.length || 0;
  const leave = overview?.leave;
  const files = documents?.length || 0;
  const newDocuments = (documents || []).filter(isNew).length;

  return (
    <>
      {has('attendance') ? (
        <AttendanceHero
          active={clock.isCheckedIn}
          status={clock.isCheckedIn ? 'Checked In' : 'Not Checked In'}
          place={place}
          facts={[
            ['Check-in', activeLog ? timeOf(activeLog.checkIn) : '--:--'],
            ['Expected out', overview?.expectedOut || '--:--'],
            ['Hours logged', hoursLogged(activeLog) || '0h 0m'],
          ]}
          action={<ClockButton {...clock} onDark />}
        />
      ) : (
        <HeroBanner title={`Hello, ${overview?.employee.firstName || 'there'}!`} subtitle="Welcome to your HRMS workspace." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {has('leave') && (
          <StatCard icon={Calendar} tone="blue" value={leave ? `${leave.daysLeft} day${leave.daysLeft === 1 ? '' : 's'}` : '—'} label="Leave Balance" badge={leave?.year} />
        )}
        {has('payroll') && (
          <StatCard
            icon={DollarSign}
            tone="green"
            value={lastPayslip ? money(lastPayslip.netAmount) : '—'}
            label="Last Payslip"
            badge={lastPayslip && <span className="capitalize">{lastPayslip.status}</span>}
            badgeTone={lastPayslip?.status === 'paid' ? 'green' : 'amber'}
          />
        )}
        <StatCard icon={Monitor} tone="purple" value={`${assets} active`} label="Assets" badge={assets ? 'All OK' : undefined} />
        <StatCard
          icon={File}
          tone="amber"
          value={documents ? `${files} file${files === 1 ? '' : 's'}` : '—'}
          label="Documents"
          badge={newDocuments ? `${newDocuments} new` : undefined}
        />
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <QuickActions actions={EMPLOYEE_ACTIONS} activeModules={activeModules} />
        <div className="space-y-[15px]">
          {has('leave') && leave && <LeaveBalance rows={leave.balance} />}
          {has('payroll') && <RecentPayslips payrolls={payrolls} path="/employee/payroll" showAmounts={showAmounts} onToggle={() => setShowAmounts((v) => !v)} />}
        </div>
      </div>

      <Announcements announcements={overview?.announcements} documents={documents} />
    </>
  );
}

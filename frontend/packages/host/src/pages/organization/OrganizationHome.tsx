import { useState } from 'react';
import { BriefcaseBusiness, Calendar, Clock, CloudUpload, DollarSign, File, Monitor, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Banner, StatCard } from '../../components/ui';
import { adminBase } from '../../components/layout/navigation';
import type { Announcement } from '../../components/layout/useEmployeeOverview';
import { apiRequest } from '../../utils/api';
import { isNew, type CompanyDocument } from '../employee/hooks/useCompanyDocuments';
import Announcements from '../employee/sections/Announcements';
import AttendanceHero from '../employee/sections/AttendanceHero';
import { LinkButton, QuickActions, RecentPayslips, money, type QuickAction } from '../employee/sections/HomePanels';
import AnnouncementForm from './AnnouncementForm';
import LeaveRequests from './LeaveRequests';
import type { AdminRole, Organization } from './types';
import { useApiData } from './useApiData';

const actionsFor = (base: string): QuickAction[] => [
  { label: 'Approve Leave', icon: Calendar, tone: 'bg-blue-50 text-blue-600', path: `${base}/leave`, module: 'leave' },
  { label: 'Attendance Log', icon: Clock, tone: 'bg-violet-50 text-violet-600', path: `${base}/attendance`, module: 'attendance' },
  { label: 'Run Payroll', icon: DollarSign, tone: 'bg-emerald-50 text-emerald-600', path: `${base}/payroll`, module: 'payroll' },
  { label: 'Upload Doc', icon: CloudUpload, tone: 'bg-amber-50 text-amber-600', path: `${base}/documents` },
  { label: 'Assign Asset', icon: BriefcaseBusiness, tone: 'bg-cyan-50 text-cyan-600', path: `${base}/assets` },
  { label: 'View Team', icon: Users, tone: 'bg-pink-50 text-pink-600', path: `${base}/employees` },
];

/** Dashboard of the design with the numbers of a whole company, or of all companies for a super admin. */
export default function OrganizationHome({ role, activeModules }: { role: AdminRole; activeModules: string[] }) {
  const navigate = useNavigate();
  const base = adminBase(role);
  const { data, error: loadError, reload } = useApiData<Organization>('/dashboard/organization');
  const { data: documents } = useApiData<CompanyDocument[]>('/rag/documents');
  const [showAmounts, setShowAmounts] = useState(false);
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const has = (module: string) => activeModules.includes(module);

  const run = async (action: () => Promise<unknown>, text: string) => {
    try {
      await action();
      setMessage({ kind: 'success', text });
      await reload();
      return true;
    } catch (err: any) {
      setMessage({ kind: 'error', text: err.message || 'Could not save' });
      return false;
    }
  };
  const decide = (id: string, status: 'approved' | 'rejected') =>
    void run(() => apiRequest(`/leave/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }), `Leave request ${status}.`);
  const publish = async (item: object) => {
    const done = await run(() => apiRequest('/company/announcements', { method: 'POST', body: JSON.stringify(item) }), 'Announcement published.');
    if (done) setWriting(false);
    return done;
  };
  const remove = (item: Announcement) => {
    if (window.confirm(`Delete "${item.title}"?`)) void run(() => apiRequest(`/company/announcements/${item.id}`, { method: 'DELETE' }), 'Announcement deleted.');
  };

  if (!data) return loadError ? <Banner kind="error">{loadError}</Banner> : <p className="text-[13px] text-slate-400">Loading…</p>;
  const { attendance, leave, payroll, assets } = data;
  const files = documents?.length || 0;
  const newFiles = (documents || []).filter(isNew).length;

  return (
    <div className="mx-auto max-w-[1290px] space-y-[18px]">
      {message && <Banner kind={message.kind}>{message.text}</Banner>}
      <AttendanceHero
        active={attendance.present > 0}
        status={has('attendance') ? `${attendance.present} Checked In` : 'Overview'}
        place={data.name}
        facts={[
          ...(data.companies != null ? [['Companies', data.companies] as [string, number]] : []),
          ['Employees', data.employees],
          ['Checked in', has('attendance') ? attendance.present : '--'],
          ['On leave', has('leave') ? attendance.onLeave : '--'],
          ['Not in', has('attendance') ? attendance.notIn : '--'],
        ]}
        action={has('attendance') && <button type="button" onClick={() => navigate(`${base}/attendance`)} className="hrms-btn-hero">View Attendance</button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {has('leave') && <StatCard icon={Calendar} tone="blue" value={`${leave.pending} pending`} label="Leave Requests" badge={leave.pending ? 'Action' : 'All done'} />}
        {has('payroll') && (
          <StatCard
            icon={DollarSign}
            tone="green"
            value={payroll[0] ? money(payroll[0].netAmount) : '—'}
            label="Last Payroll"
            badge={payroll[0] && <span className="capitalize">{payroll[0].status}</span>}
            badgeTone={payroll[0]?.status === 'paid' ? 'green' : 'amber'}
          />
        )}
        <StatCard icon={Monitor} tone="purple" value={`${assets} active`} label="Assets" badge={assets ? 'All OK' : undefined} />
        <StatCard icon={File} tone="amber" value={documents ? `${files} file${files === 1 ? '' : 's'}` : '—'} label="Documents" badge={newFiles ? `${newFiles} new` : undefined} />
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <QuickActions fill actions={actionsFor(base)} activeModules={activeModules} />
        <div className="space-y-[15px]">
          {has('leave') && <LeaveRequests requests={leave.requests} path={`${base}/leave`} showCompany={role === 'super_admin'} onDecide={decide} />}
          {has('payroll') && <RecentPayslips payrolls={payroll} path={`${base}/payroll`} showAmounts={showAmounts} onToggle={() => setShowAmounts((v) => !v)} />}
        </div>
      </div>

      <Announcements
        announcements={data.announcements}
        documents={documents}
        action={<LinkButton onClick={() => setWriting((v) => !v)}>{writing ? 'Cancel' : 'New announcement'}</LinkButton>}
        form={writing && <AnnouncementForm everyone={role === 'super_admin'} onPublish={publish} />}
        onDelete={remove}
      />
    </div>
  );
}

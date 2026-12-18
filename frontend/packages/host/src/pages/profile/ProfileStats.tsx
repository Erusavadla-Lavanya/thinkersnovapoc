import {
  Bell, Blocks, BriefcaseBusiness, Building2, Calendar, CalendarDays, Clock, File, Hourglass, Monitor, ShieldCheck, Star, UserCheck, Users,
} from 'lucide-react';
import { StatCard } from '../../components/ui';
import { isNew, type CompanyDocument } from '../employee/hooks/useCompanyDocuments';
import { useNotifications } from '../../components/layout/useNotifications';
import { leaveCard, learningCard, performanceCard } from './metrics';
import type { ProfileData } from './types';

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>
);

interface Props {
  data: ProfileData;
  modules: string[];
  /** Sign-in email of the viewer, for their notifications. */
  email: string;
  /** False when an admin looks at an employee: their notifications are not visible. */
  own: boolean;
  documents: CompanyDocument[] | null;
}

/** Headline numbers for the role. Every number comes from the database; nothing is a sample value. */
export default function ProfileStats({ data, modules, email, own, documents }: Props) {
  const { stats, role } = data;
  const { unread } = useNotifications(email, role, modules.includes('leave'), own && role === 'employee');

  if (role === 'super_admin') {
    return (
      <Grid>
        <StatCard icon={Building2} tone="blue" value={stats.companies} label="Companies" />
        <StatCard icon={ShieldCheck} tone="green" value={stats.activeCompanies} label="Active companies" />
        <StatCard icon={Hourglass} tone="amber" value={stats.pendingApprovals} label="Pending approvals" badge={stats.pendingApprovals ? 'Action' : undefined} />
        <StatCard icon={Users} tone="purple" value={stats.users} label="Platform users" />
      </Grid>
    );
  }
  if (role === 'tenant_admin') {
    return (
      <Grid>
        <StatCard icon={Users} tone="blue" value={stats.employees} label="Employees" />
        <StatCard icon={UserCheck} tone="green" value={stats.admins} label="Company admins" />
        <StatCard icon={CalendarDays} tone="amber" value={stats.pendingLeaves} label="Leave requests to review" badge={stats.pendingLeaves ? 'Action' : undefined} />
        <StatCard icon={Blocks} tone="purple" value={stats.activeModules} label="Active modules" />
      </Grid>
    );
  }

  const { profile } = data;
  const leave = modules.includes('leave');
  const percent = stats.attendancePercent ?? (stats.weekdays ? Math.min(100, Math.round((stats.attendanceDays / stats.weekdays) * 100)) : 0);
  const newDocuments = (documents || []).filter(isNew).length;
  const files = (documents?.length || 0) + (stats.personalDocuments || 0);
  const assets = profile?.assets?.length || 0;
  return (
    <Grid>
      <StatCard icon={Calendar} tone="blue" {...(leave ? leaveCard(data) : { value: '—', label: 'Leave Balance' })} />
      <StatCard icon={Clock} tone="green" label="Attendance / Month"
        {...(modules.includes('attendance') ? { value: `${stats.attendanceDays} / ${stats.weekdays}`, badge: `${percent}%` } : { value: '—' })} />
      <StatCard icon={Monitor} tone="purple" label="Assigned Assets" value={`${assets} item${assets === 1 ? '' : 's'}`} badge={assets ? 'Active' : undefined} />
      <StatCard icon={Bell} tone="amber" label="Pending Requests" value={leave ? stats.pendingRequests : '—'} badge={leave && stats.pendingRequests ? 'Action' : undefined} />
      <StatCard icon={Bell} tone="rose" label="Unread Notifications" value={own ? unread : '—'} badge={own && unread ? 'New' : undefined} />
      <StatCard icon={File} tone="green" label="Documents Uploaded"
        value={documents ? `${files} file${files === 1 ? '' : 's'}` : '—'} badge={newDocuments ? `${newDocuments} new` : undefined} />
      <StatCard icon={BriefcaseBusiness} tone="blue" label="Learning Progress" {...learningCard(profile?.learningProgress)} />
      <StatCard icon={Star} tone="amber" label="Performance Score" {...performanceCard(profile?.performanceScore)} />
    </Grid>
  );
}

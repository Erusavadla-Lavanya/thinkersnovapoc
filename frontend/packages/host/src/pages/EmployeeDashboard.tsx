import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import PayrollTab from './employee/PayrollTab';
import {
  Clock, CalendarDays, DollarSign, Bot, Eye, EyeOff, Play, Square,
  CalendarCheck, CalendarClock, ShieldCheck, ArrowRight,
} from 'lucide-react';
import { Banner, Panel, PageHeader, Pill, StatCard, StatusPill, tableCls } from '../components/ui';
import { displayNameFor } from '../components/layout/AppSidebar';

export default function EmployeeDashboard() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPath = () => {
    if (location.pathname.includes('/employee/attendance')) return 'attendance';
    if (location.pathname.includes('/employee/leave')) return 'leave';
    if (location.pathname.includes('/employee/payroll')) return 'payroll';
    return 'home';
  };

  const activeTab = getTabFromPath();
  const [user, setUser] = useState<any>(null);

  // Attendance states
  const [attendanceLogs, setAttendanceLogs] = useState<any[]>([]);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [currentAttendanceId, setCurrentAttendanceId] = useState<string | null>(null);

  // Leaves states
  const [leaves, setLeaves] = useState<any[]>([]);
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveType, setLeaveType] = useState('annual');

  // Payroll states
  const [payrolls, setPayrolls] = useState<any[]>([]);

  // Banners
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const loadUserData = () => {
    const userStr = sessionStorage.getItem('hrms.user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    }
  };

  const getSubscribedModules = () => {
    const modulesStr = sessionStorage.getItem('hrms.modules') || 'attendance,payroll,leave';
    return modulesStr.split(',').map((m: string) => m.trim().toLowerCase());
  };

  const activeModules = getSubscribedModules();

  const fetchAttendance = async () => {
    try {
      const data = await apiRequest('/attendance');
      setAttendanceLogs(data);
      const activeCheckIn = data.find((log: any) => !log.checkOut);
      if (activeCheckIn) {
        setIsCheckedIn(true);
        setCurrentAttendanceId(activeCheckIn.id);
      } else {
        setIsCheckedIn(false);
        setCurrentAttendanceId(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchLeaves = async () => {
    try {
      const data = await apiRequest('/leave');
      setLeaves(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPayrolls = async () => {
    try {
      const data = await apiRequest('/payroll');
      setPayrolls(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAllData = async () => {
    loadUserData();
    if (activeTab === 'home') {
      // Dashboard widgets: only call modules the company subscribes to.
      await Promise.all([
        activeModules.includes('attendance') ? fetchAttendance() : null,
        activeModules.includes('leave') ? fetchLeaves() : null,
        activeModules.includes('payroll') ? fetchPayrolls() : null,
      ]);
    } else if (activeTab === 'attendance' && activeModules.includes('attendance')) {
      await fetchAttendance();
    } else if (activeTab === 'leave' && activeModules.includes('leave')) {
      await fetchLeaves();
    } else if (activeTab === 'payroll' && activeModules.includes('payroll')) {
      await fetchPayrolls();
    }
  };

  useEffect(() => {
    loadAllData();
  }, [activeTab]);

  const handleCheckIn = async () => {
    setError('');
    setSuccess('');
    try {
      const response = await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          checkIn: new Date().toISOString(),
          status: 'present',
          notes: 'Checked in via Self Portal',
        }),
      });
      setSuccess('Checked in successfully!');
      setIsCheckedIn(true);
      setCurrentAttendanceId(response.id);
      fetchAttendance();
    } catch (err: any) {
      setError(err.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    if (!currentAttendanceId) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/attendance/${currentAttendanceId}/checkout`, {
        method: 'POST',
      });
      setSuccess('Checked out successfully!');
      setIsCheckedIn(false);
      setCurrentAttendanceId(null);
      fetchAttendance();
    } catch (err: any) {
      setError(err.message || 'Check-out failed');
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!leaveStart || !leaveEnd) {
      setError('Please provide both start date and end date.');
      return;
    }

    try {
      await apiRequest('/leave', {
        method: 'POST',
        body: JSON.stringify({
          startDate: leaveStart,
          endDate: leaveEnd,
          type: leaveType,
        }),
      });
      setSuccess('Leave request applied successfully! Status is pending approval.');
      setLeaveStart('');
      setLeaveEnd('');
      fetchLeaves();
    } catch (err: any) {
      setError(err.message || 'Failed to apply for leave');
    }
  };

  const [showAmounts, setShowAmounts] = useState(false);
  const money = (n: number) => `₹${Number(n || 0).toLocaleString()}`;
  const masked = '••••••';

  const activeLog = attendanceLogs.find((log: any) => !log.checkOut);
  const hoursLogged = (() => {
    if (!activeLog) return null;
    const mins = Math.max(0, Math.floor((Date.now() - new Date(activeLog.checkIn).getTime()) / 60000));
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  })();
  const now = new Date();
  const daysThisMonth = new Set(
    attendanceLogs
      .filter((l: any) => {
        const d = new Date(l.checkIn);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .map((l: any) => new Date(l.checkIn).toDateString()),
  ).size;
  const pendingLeaves = leaves.filter((l: any) => l.status === 'pending').length;
  const approvedLeaves = leaves.filter((l: any) => l.status === 'approved').length;
  const sortedPayrolls = [...payrolls].sort((a: any, b: any) => new Date(b.period).getTime() - new Date(a.period).getTime());
  const lastPayslip = sortedPayrolls[0];
  const leaveDays = (l: any) => Math.max(1, Math.round((new Date(l.endDate).getTime() - new Date(l.startDate).getTime()) / 86400000) + 1);
  const leaveByType = ['casual', 'sick', 'annual'].map((type) => {
    const ofType = leaves.filter((l: any) => l.type === type && l.status !== 'rejected');
    return { type, requests: ofType.length, days: ofType.reduce((sum: number, l: any) => sum + leaveDays(l), 0) };
  });
  const maxLeaveDays = Math.max(1, ...leaveByType.map((t) => t.days));
  const leaveBarColor: Record<string, string> = { casual: 'var(--primary)', sick: '#7c3aed', annual: '#059669' };
  const timeOf = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const quickActions = [
    activeModules.includes('leave') && { label: 'Apply Leave', icon: CalendarDays, tone: 'bg-blue-50 text-blue-600', path: '/employee/leave' },
    activeModules.includes('attendance') && { label: 'Attendance', icon: Clock, tone: 'bg-violet-50 text-violet-600', path: '/employee/attendance' },
    activeModules.includes('payroll') && { label: 'Payslips', icon: DollarSign, tone: 'bg-emerald-50 text-emerald-600', path: '/employee/payroll' },
    { label: 'AI Assistant', icon: Bot, tone: 'bg-amber-50 text-amber-600', path: '/ai-assistant' },
  ].filter(Boolean) as { label: string; icon: any; tone: string; path: string }[];

  const ClockButton = ({ onDark = false }: { onDark?: boolean }) =>
    isCheckedIn ? (
      <button
        onClick={handleCheckOut}
        className={
          onDark
            ? 'inline-flex items-center gap-2 rounded-[10px] border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20'
            : 'inline-flex items-center gap-2 rounded-[10px] bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700'
        }
      >
        <Square size={15} />
        Check Out
      </button>
    ) : (
      <button
        onClick={handleCheckIn}
        className={
          onDark
            ? 'inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-blue-50'
            : 'inline-flex items-center gap-2 rounded-[10px] bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700'
        }
      >
        <Play size={15} />
        Check In
      </button>
    );

  return (
    <div className="mx-auto max-w-[1240px] space-y-5">
      {success && <Banner kind="success">{success}</Banner>}
      {error && <Banner kind="error">{error}</Banner>}

      {/* ---------------- Dashboard ---------------- */}
      {activeTab === 'home' && (
        <>
          {/* Hero: attendance status (design "Today's Attendance") or welcome */}
          <div className="hrms-hero relative overflow-hidden rounded-[14px] px-6 py-5 text-white">
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                {activeModules.includes('attendance') ? (
                  <>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <span className={`h-1.5 w-1.5 rounded-full ${isCheckedIn ? 'bg-emerald-400' : 'bg-white/50'}`} />
                      <span className={isCheckedIn ? '' : 'text-white/70'}>{isCheckedIn ? 'Checked In' : 'Not Checked In'}</span>
                    </div>
                    <h2 className="mt-1 text-[19px] font-bold">
                      Hello, {displayNameFor(user?.email) || 'there'} — Today's Attendance
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Check-in</div>
                        <div className="font-mono text-[15px] font-bold">{activeLog ? timeOf(activeLog.checkIn) : '--:--'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Hours logged</div>
                        <div className="font-mono text-[15px] font-bold">{hoursLogged || '0h 0m'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-white/60">Days this month</div>
                        <div className="font-mono text-[15px] font-bold">{daysThisMonth}</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-[19px] font-bold">Hello, {displayNameFor(user?.email) || 'there'}!</h2>
                    <p className="mt-1 text-[13px] text-white/75">Welcome to your HRMS workspace.</p>
                  </>
                )}
              </div>
              {activeModules.includes('attendance') && <ClockButton onDark />}
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {activeModules.includes('attendance') && (
              <StatCard icon={CalendarCheck} tone="blue" value={`${daysThisMonth} days`} label="Attendance this month" badge={now.toLocaleString('default', { month: 'short' })} />
            )}
            {activeModules.includes('payroll') && (
              <StatCard
                icon={DollarSign}
                tone="green"
                value={lastPayslip ? (showAmounts ? money(lastPayslip.netAmount) : masked) : '—'}
                label="Last payslip (net)"
                badge={lastPayslip?.status}
                badgeTone={lastPayslip?.status === 'paid' ? 'green' : 'amber'}
              />
            )}
            {activeModules.includes('leave') && (
              <StatCard icon={CalendarClock} tone="amber" value={pendingLeaves} label="Leave requests pending" badge={pendingLeaves ? 'Action' : undefined} />
            )}
            {activeModules.includes('leave') && (
              <StatCard icon={CalendarDays} tone="purple" value={approvedLeaves} label="Leaves approved" />
            )}
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
            {/* Quick actions */}
            <Panel title="Quick Actions">
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.label}
                      onClick={() => navigate(a.path)}
                      className="flex flex-col items-center gap-2 rounded-[10px] border border-[var(--border)] bg-white px-3 py-4 text-[12.5px] font-medium text-slate-700 transition hover:border-primary/40 hover:bg-primary/5"
                    >
                      <span className={`hrms-icon-tile !h-8 !w-8 ${a.tone}`}>
                        <Icon size={16} />
                      </span>
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </Panel>

            <div className="space-y-5">
              {activeModules.includes('leave') && (
                <Panel
                  title="Leave Overview"
                  actions={
                    <button onClick={() => navigate('/employee/leave')} className="text-[12.5px] font-semibold text-primary hover:opacity-80">
                      Apply →
                    </button>
                  }
                >
                  <div className="grid gap-4 sm:grid-cols-3">
                    {leaveByType.map((t) => (
                      <div key={t.type}>
                        <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                          <span>{t.type}</span>
                          <span style={{ color: leaveBarColor[t.type] }}>{t.days}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                          <div className="h-1.5 rounded-full" style={{ width: `${(t.days / maxLeaveDays) * 100}%`, background: leaveBarColor[t.type] }} />
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400">
                          {t.days} day{t.days === 1 ? '' : 's'} · {t.requests} request{t.requests === 1 ? '' : 's'}
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {activeModules.includes('payroll') && (
                <Panel
                  title="Recent Payslips"
                  actions={
                    <>
                      <button onClick={() => setShowAmounts((v) => !v)} className="hrms-btn-secondary !px-2.5 !py-1 !text-[12px]">
                        {showAmounts ? <EyeOff size={13} /> : <Eye size={13} />}
                        {showAmounts ? 'Hide' : 'Show'}
                      </button>
                      <button onClick={() => navigate('/employee/payroll')} className="text-[12.5px] font-semibold text-primary hover:opacity-80">
                        View all →
                      </button>
                    </>
                  }
                  bodyClassName="px-5 pb-2"
                >
                  <div className="divide-y divide-slate-100">
                    {sortedPayrolls.slice(0, 3).map((p: any) => (
                      <div key={p.id} className="flex items-center gap-3 py-3">
                        <span className="hrms-icon-tile !h-8 !w-8 bg-emerald-50 text-emerald-600">
                          <DollarSign size={15} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-semibold text-slate-900">
                            {new Date(p.period).toLocaleString('default', { month: 'long', year: 'numeric' })}
                          </div>
                          <div className="text-[11.5px] text-slate-400">Gross: {showAmounts ? money(p.grossAmount) : masked}</div>
                        </div>
                        <div className="font-mono text-[13px] font-semibold text-slate-800">{showAmounts ? money(p.netAmount) : masked}</div>
                        <StatusPill status={p.status} />
                      </div>
                    ))}
                    {sortedPayrolls.length === 0 && <div className="py-6 text-center text-[13px] text-slate-400">No payslips generated yet.</div>}
                  </div>
                </Panel>
              )}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)]">
            <Panel title="Company Announcements" actions={<Pill tone="rose">2 new</Pill>}>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-[10px] border border-blue-100 bg-blue-50/40 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13.5px] font-semibold text-slate-900">System Update Completed</div>
                    <Pill tone="blue">Platform</Pill>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-slate-500">The HRMS Platform migration to Multi-Tenant isolation is now complete.</p>
                </div>
                <div className="rounded-[10px] border border-[var(--border)] bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[13.5px] font-semibold text-slate-900">Welcome Tenant Admins!</div>
                    <Pill tone="green">Update</Pill>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-slate-500">All companies can now customize their active module subscriptions.</p>
                </div>
              </div>
            </Panel>

            <Panel title="My Account">
              <dl className="space-y-3 text-[13px]">
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Work email</dt>
                  <dd className="mt-0.5 font-medium text-slate-800 break-all">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Access role</dt>
                  <dd className="mt-0.5 font-medium capitalize text-slate-800">{user?.role?.replace('_', ' ')}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    <ShieldCheck size={12} /> Permissions
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1">
                    {user?.permissions?.map((p: string) => (
                      <span key={p} className="rounded-md border border-[var(--border)] bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {p}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            </Panel>
          </div>
        </>
      )}

      {/* ---------------- Attendance ---------------- */}
      {activeTab === 'attendance' && activeModules.includes('attendance') && (
        <div className="space-y-5">
          <PageHeader title="Attendance" subtitle="Clock in and out, and review your attendance history." />
          <div className="hrms-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className={`hrms-icon-tile ${isCheckedIn ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                <Clock size={18} />
              </span>
              <div>
                <h3 className="text-[14.5px] font-bold text-slate-900">Self Clock-In / Out</h3>
                <p className="text-[13px] text-slate-500">
                  {isCheckedIn ? `Clocked in${activeLog ? ` at ${timeOf(activeLog.checkIn)} · ${hoursLogged}` : ''}` : 'You are currently clocked out.'}
                </p>
              </div>
            </div>
            <ClockButton />
          </div>

          <Panel title="Recent Attendance History" bodyClassName="pt-3">
            <div className="overflow-x-auto">
              <table className={tableCls.table}>
                <thead>
                  <tr className={tableCls.headRow}>
                    <th className={tableCls.th}>Check In</th>
                    <th className={tableCls.th}>Check Out</th>
                    <th className={tableCls.th}>Status</th>
                    <th className={tableCls.th}>Notes</th>
                  </tr>
                </thead>
                <tbody className={tableCls.body}>
                  {attendanceLogs.map((log: any) => (
                    <tr key={log.id} className={tableCls.row}>
                      <td className={`${tableCls.td} font-mono`}>{new Date(log.checkIn).toLocaleString()}</td>
                      <td className={`${tableCls.td} font-mono`}>
                        {log.checkOut ? new Date(log.checkOut).toLocaleString() : <Pill tone="green">Active</Pill>}
                      </td>
                      <td className={tableCls.td}><StatusPill status={log.status} /></td>
                      <td className={`${tableCls.td} text-slate-500`}>{log.notes || '—'}</td>
                    </tr>
                  ))}
                  {attendanceLogs.length === 0 && (
                    <tr><td colSpan={4} className={tableCls.empty}>No attendance logged yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* ---------------- Leave ---------------- */}
      {activeTab === 'leave' && activeModules.includes('leave') && (
        <div className="space-y-5">
          <PageHeader title="Leaves" subtitle="Apply for leave and track your requests." />
          <div className="grid gap-5 lg:grid-cols-3">
            <form onSubmit={handleApplyLeave} className="hrms-card space-y-4 p-5 lg:col-span-1">
              <h3 className="text-[14.5px] font-bold text-slate-900">Apply for Leave</h3>
              <div>
                <label htmlFor="leave-start" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Start Date</label>
                <input id="leave-start" type="date" className="hrms-input" value={leaveStart} onChange={(e) => setLeaveStart(e.target.value)} />
              </div>
              <div>
                <label htmlFor="leave-end" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">End Date</label>
                <input id="leave-end" type="date" className="hrms-input" value={leaveEnd} min={leaveStart || undefined} onChange={(e) => setLeaveEnd(e.target.value)} />
              </div>
              <div>
                <label htmlFor="leave-type" className="mb-1.5 block text-[12.5px] font-semibold text-slate-700">Leave Type</label>
                <select id="leave-type" className="hrms-input" value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                  <option value="annual">Annual Leave</option>
                  <option value="sick">Sick Leave</option>
                  <option value="casual">Casual Leave</option>
                </select>
              </div>
              <button type="submit" className="hrms-btn-primary w-full">
                <ArrowRight size={15} />
                Submit Request
              </button>
            </form>

            <Panel title="Leave Applications" className="lg:col-span-2" bodyClassName="pt-3">
              <div className="overflow-x-auto">
                <table className={tableCls.table}>
                  <thead>
                    <tr className={tableCls.headRow}>
                      <th className={tableCls.th}>Dates</th>
                      <th className={tableCls.th}>Type</th>
                      <th className={tableCls.th}>Days</th>
                      <th className={`${tableCls.th} text-center`}>Status</th>
                    </tr>
                  </thead>
                  <tbody className={tableCls.body}>
                    {leaves.map((l: any) => (
                      <tr key={l.id} className={tableCls.row}>
                        <td className={`${tableCls.td} font-mono`}>
                          {new Date(l.startDate).toLocaleDateString()} → {new Date(l.endDate).toLocaleDateString()}
                        </td>
                        <td className={`${tableCls.td} capitalize`}>{l.type}</td>
                        <td className={tableCls.td}>{leaveDays(l)}</td>
                        <td className={`${tableCls.td} text-center`}><StatusPill status={l.status} /></td>
                      </tr>
                    ))}
                    {leaves.length === 0 && (
                      <tr><td colSpan={4} className={tableCls.empty}>No leave applications found.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* ---------------- Payroll ---------------- */}
      {activeTab === 'payroll' && activeModules.includes('payroll') && (
        <div className="space-y-5">
          <PageHeader title="Payroll" subtitle="Your monthly payslips." />
          <PayrollTab payrolls={sortedPayrolls} />
        </div>
      )}
    </div>
  );
}

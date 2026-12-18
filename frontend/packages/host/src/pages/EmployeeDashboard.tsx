import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ownRequest } from '../utils/api';
import PayrollTab from './employee/PayrollTab';
import EmployeeHome from './employee/sections/EmployeeHome';
import EmployeeAttendance from './employee/sections/EmployeeAttendance';
import EmployeeLeave from './employee/sections/EmployeeLeave';
import { Banner, PageHeader } from '../components/ui';
import type { EmployeeOverview } from '../components/layout/useEmployeeOverview';

export default function EmployeeDashboard({ overview }: { overview: EmployeeOverview | null }) {
  const location = useLocation();

  const getTabFromPath = () => {
    if (location.pathname.includes('/employee/attendance')) return 'attendance';
    if (location.pathname.includes('/employee/leave')) return 'leave';
    if (location.pathname.includes('/employee/payroll')) return 'payroll';
    return 'home';
  };

  const activeTab = getTabFromPath();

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

  const getSubscribedModules = () => {
    const modulesStr = sessionStorage.getItem('hrms.modules') || 'attendance,payroll,leave';
    return modulesStr.split(',').map((m: string) => m.trim().toLowerCase());
  };

  const activeModules = getSubscribedModules();

  const fetchAttendance = async () => {
    try {
      const data = await ownRequest('/attendance');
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
      const data = await ownRequest('/leave');
      setLeaves(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPayrolls = async () => {
    try {
      const data = await ownRequest('/payroll');
      setPayrolls(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadAllData = async () => {
    if (activeTab === 'home') {
      // Dashboard widgets: only call modules the company subscribes to.
      await Promise.all([
        activeModules.includes('attendance') ? fetchAttendance() : null,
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
      const response = await ownRequest('/attendance', {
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
      await ownRequest(`/attendance/${currentAttendanceId}/checkout`, {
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
      await ownRequest('/leave', {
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

  const sortedPayrolls = [...payrolls].sort((a: any, b: any) => new Date(b.period).getTime() - new Date(a.period).getTime());
  const clock = { isCheckedIn, onCheckIn: handleCheckIn, onCheckOut: handleCheckOut };

  return (
    <div className="mx-auto max-w-[1290px] space-y-[18px]">
      {success && <Banner kind="success">{success}</Banner>}
      {error && <Banner kind="error">{error}</Banner>}

      {activeTab === 'home' && (
        <EmployeeHome {...clock} overview={overview} activeModules={activeModules} attendanceLogs={attendanceLogs} payrolls={sortedPayrolls} />
      )}
      {activeTab === 'attendance' && activeModules.includes('attendance') && <EmployeeAttendance {...clock} attendanceLogs={attendanceLogs} />}
      {activeTab === 'leave' && activeModules.includes('leave') && (
        <EmployeeLeave
          leaves={leaves}
          leaveStart={leaveStart}
          setLeaveStart={setLeaveStart}
          leaveEnd={leaveEnd}
          setLeaveEnd={setLeaveEnd}
          leaveType={leaveType}
          setLeaveType={setLeaveType}
          onApply={handleApplyLeave}
        />
      )}
      {activeTab === 'payroll' && activeModules.includes('payroll') && (
        <div className="space-y-5">
          <PageHeader title="Payroll" subtitle="Your monthly payslips." />
          <PayrollTab payrolls={sortedPayrolls} />
        </div>
      )}
    </div>
  );
}

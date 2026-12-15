import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Building, RefreshCw } from 'lucide-react';
import { useCompanyAdmin } from './tenant-admin/hooks/useCompanyAdmin';
import { useEmployeesAdmin } from './tenant-admin/hooks/useEmployeesAdmin';
import { useAttendanceAdmin } from './tenant-admin/hooks/useAttendanceAdmin';
import { useLeaveAdmin } from './tenant-admin/hooks/useLeaveAdmin';
import { usePayrollAdmin } from './tenant-admin/hooks/usePayrollAdmin';
import DashboardTab from './tenant-admin/DashboardTab';
import { Banner, HeroBanner } from '../components/ui';
import EmployeesTab from './tenant-admin/EmployeesTab';
import ModulesTab from './tenant-admin/ModulesTab';
import SettingsTab from './tenant-admin/SettingsTab';
import ReportsTab from './tenant-admin/ReportsTab';
import AttendanceTab from './tenant-admin/AttendanceTab';
import LeaveTab from './tenant-admin/LeaveTab';
import PayrollTab from './tenant-admin/PayrollTab';

export default function TenantAdmin() {
  const location = useLocation();

  const getTabFromPath = () => {
    if (location.pathname.includes('/company/employees') || location.pathname.includes('/admin/employees')) return 'employees';
    if (location.pathname.includes('/company/modules') || location.pathname.includes('/admin/modules')) return 'modules';
    if (location.pathname.includes('/company/settings') || location.pathname.includes('/admin/settings')) return 'settings';
    if (location.pathname.includes('/company/reports') || location.pathname.includes('/admin/reports')) return 'reports';
    if (location.pathname.includes('/company/attendance') || location.pathname.includes('/admin/attendance')) return 'attendance';
    if (location.pathname.includes('/company/leave') || location.pathname.includes('/admin/leave')) return 'leave';
    if (location.pathname.includes('/company/payroll') || location.pathname.includes('/admin/payroll')) return 'payroll';
    return 'dashboard';
  };

  const activeTab = getTabFromPath();

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const company = useCompanyAdmin({ setSuccess, setError });
  const employeesHook = useEmployeesAdmin({ setSuccess, setError, onChanged: company.fetchKpis });
  const attendance = useAttendanceAdmin({ setSuccess, setError, onChanged: company.fetchKpis });
  const leave = useLeaveAdmin({ setSuccess, setError });
  const payroll = usePayrollAdmin({ setSuccess, setError, onChanged: company.fetchKpis });

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      await Promise.all([company.fetchKpis(), employeesHook.fetchEmployees(), company.fetchSettings()]);
      if (activeTab === 'attendance') {
        await attendance.fetchAttendanceLogs();
      } else if (activeTab === 'leave') {
        await leave.fetchLeaveRequests();
      } else if (activeTab === 'payroll' || activeTab === 'reports') {
        await payroll.fetchPayrolls();
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow={location.pathname.startsWith('/admin') ? 'Super Admin' : 'Company Admin'}
        title={`${company.companyName || 'Company'} Admin Portal`}
        subtitle="Manage organization directory, subscribe modules and view department analytics."
        actions={
          <button onClick={loadAll} className="hrms-btn-hero" title="Refresh Data">
            <RefreshCw size={17} />
            Refresh
          </button>
        }
      />

      {success && <Banner kind="success">{success}</Banner>}

      {error && <Banner kind="error">{error}</Banner>}

      {activeTab === 'dashboard' && <DashboardTab kpis={company.kpis} modulesMap={company.modulesMap} />}
      {activeTab === 'employees' && <EmployeesTab {...employeesHook} />}
      {activeTab === 'modules' && (
        <ModulesTab modulesMap={company.modulesMap} handleToggleModule={company.handleToggleModule} />
      )}
      {activeTab === 'settings' && (
        <SettingsTab
          companyName={company.companyName}
          setCompanyName={company.setCompanyName}
          domain={company.domain}
          theme={company.theme}
          handleSaveSettings={company.handleSaveSettings}
          handleSaveTheme={company.handleSaveTheme}
        />
      )}
      {activeTab === 'reports' && <ReportsTab employees={employeesHook.employees} payrolls={payroll.payrolls} />}
      {activeTab === 'attendance' && (
        <AttendanceTab
          attendanceLogs={attendance.attendanceLogs}
          employees={employeesHook.employees}
          fetchAttendanceLogs={attendance.fetchAttendanceLogs}
          handleCheckOutAttendance={attendance.handleCheckOutAttendance}
          handleDeleteAttendance={attendance.handleDeleteAttendance}
          handleUpdateAttendanceNotes={attendance.handleUpdateAttendanceNotes}
        />
      )}
      {activeTab === 'leave' && (
        <LeaveTab
          leaveRequests={leave.leaveRequests}
          employees={employeesHook.employees}
          fetchLeaveRequests={leave.fetchLeaveRequests}
          handleUpdateLeaveStatus={leave.handleUpdateLeaveStatus}
        />
      )}
      {activeTab === 'payroll' && (
        <PayrollTab {...payroll} employees={employeesHook.employees} />
      )}
    </div>
  );
}

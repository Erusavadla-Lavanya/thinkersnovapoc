import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useCompanyAdmin } from './tenant-admin/hooks/useCompanyAdmin';
import { useEmployeesAdmin } from './tenant-admin/hooks/useEmployeesAdmin';
import { useAttendanceAdmin } from './tenant-admin/hooks/useAttendanceAdmin';
import { useLeaveAdmin } from './tenant-admin/hooks/useLeaveAdmin';
import { usePayrollAdmin } from './tenant-admin/hooks/usePayrollAdmin';
import { Banner } from '../components/ui';
import EmployeesTab from './tenant-admin/EmployeesTab';
import ModulesTab from './tenant-admin/ModulesTab';
import SettingsTab from './tenant-admin/SettingsTab';
import WorkplaceSettings from './tenant-admin/WorkplaceSettings';
import ReportsTab from './tenant-admin/ReportsTab';
import AttendanceTab from './tenant-admin/AttendanceTab';
import LeaveTab from './tenant-admin/LeaveTab';
import PayrollTab from './tenant-admin/PayrollTab';

export default function TenantAdmin() {
  const location = useLocation();

  const getTabFromPath = () => {
    const tab = location.pathname.split('/')[2];
    return ['modules', 'settings', 'reports', 'attendance', 'leave', 'payroll'].includes(tab) ? tab : 'employees';
  };

  const isCompanyAdmin = location.pathname.startsWith('/company');
  const activeTab = getTabFromPath();

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const company = useCompanyAdmin({ setSuccess, setError });
  // A super admin has no company of their own to load.
  const onChanged = async () => void (isCompanyAdmin && (await company.fetchKpis()));
  const employeesHook = useEmployeesAdmin({ setSuccess, setError, onChanged });
  const attendance = useAttendanceAdmin({ setSuccess, setError, onChanged });
  const leave = useLeaveAdmin({ setSuccess, setError });
  const payroll = usePayrollAdmin({ setSuccess, setError, onChanged });

  const loadAll = async () => {
    setError('');
    try {
      await Promise.all([employeesHook.fetchEmployees(), ...(isCompanyAdmin ? [company.fetchKpis(), company.fetchSettings()] : [])]);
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
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  return (
    <div className="mx-auto max-w-[1290px] space-y-6">
      {success && <Banner kind="success">{success}</Banner>}

      {error && <Banner kind="error">{error}</Banner>}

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
      {activeTab === 'settings' && <WorkplaceSettings setSuccess={setSuccess} setError={setError} />}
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

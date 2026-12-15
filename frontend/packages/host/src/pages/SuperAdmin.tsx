import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiRequest } from '../utils/api';
import StatsCards from './super-admin/StatsCards';
import RegisterTenantForm from './super-admin/RegisterTenantForm';
import TenantsTable from './super-admin/TenantsTable';
import ModulesTab from './super-admin/ModulesTab';
// import SystemTab from './super-admin/SystemTab'; // System Settings & Logs disabled for now
import { Banner, HeroBanner } from '../components/ui';
import { Shield, Users, Layers, Terminal, ToggleLeft, ToggleRight, Mail, Plus, RefreshCw, Edit, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

const asArray = (value: any): any[] => (Array.isArray(value) ? value : []);

export default function SuperAdmin() {
  const location = useLocation();
  const navigate = useNavigate();

  const getTabFromPath = () => {
    if (location.pathname.includes('/admin/modules')) return 'modules';
    if (location.pathname.includes('/admin/system')) return 'system';
    return 'tenants';
  };

  const activeTab = getTabFromPath();
  
  // Tenants data
  const [tenants, setTenants] = useState<any[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [domain, setDomain] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [plan, setPlan] = useState('premium');
  // The dashboard's "Register Tenant" action opens this page with the form already open.
  const [showAddForm, setShowAddForm] = useState(() => Boolean((location.state as any)?.openRegister));
  const [creatingTenant, setCreatingTenant] = useState(false);
  const [tempCredentials, setTempCredentials] = useState<{ email: string; pass: string } | null>(null);

  // System Logs & Templates
  const [logs, setLogs] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [editingTemplate, setEditingTemplate] = useState<any | null>(null);
  const [templateSubject, setTemplateSubject] = useState('');
  const [templateBody, setTemplateBody] = useState('');
  const [loadingSystem, setLoadingSystem] = useState(false);

  // Message banners
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchTenants = async () => {
    setLoadingTenants(true);
    setError('');
    try {
      const data = await apiRequest('/auth/tenants');
      setTenants(asArray(data));
    } catch (err: any) {
      setError(err.message || 'Failed to load tenants');
    } finally {
      setLoadingTenants(false);
    }
  };

  const fetchSystemData = async () => {
    setLoadingSystem(true);
    setError('');
    try {
      const logsData = await apiRequest('/auth/system/logs');
      const templatesData = await apiRequest('/auth/system/templates');
      setLogs(asArray(logsData));
      setTemplates(asArray(templatesData));
    } catch (err: any) {
      setError(err.message || 'Failed to load system data');
    } finally {
      setLoadingSystem(false);
    }
  };

  // Hydrate all data on initialization to make stats count accurate
  const loadStatsAndData = async () => {
    try {
      // Platform logs count disabled together with System Settings & Logs.
      // const logsData = await apiRequest('/auth/system/logs');
      // setLogs(asArray(logsData));
      const data = await apiRequest('/auth/tenants');
      setTenants(asArray(data));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadStatsAndData();
  }, []);

  useEffect(() => {
    if (activeTab === 'tenants') {
      fetchTenants();
    } else if (activeTab === 'system') {
      fetchSystemData();
    }
  }, [activeTab]);

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setTempCredentials(null);

    if (!companyName.trim() || !domain.trim() || !adminEmail.trim()) {
      setError('Please fill in all required fields (Company Name, Domain, Admin Email).');
      return;
    }

    if (password && password.length < 8) {
      setError('Password must be at least 8 characters, or leave it blank to auto-generate one.');
      return;
    }

    setCreatingTenant(true);
    try {
      const response = await apiRequest('/auth/register-tenant', {
        method: 'POST',
        body: JSON.stringify({
          companyName,
          domain,
          adminEmail,
          subscriptionPlan: plan,
          password: password || undefined,
        }),
      });

      setSuccess(`Tenant "${companyName}" registered successfully!`);
      setTempCredentials({ email: adminEmail, pass: password || response.temporaryPassword });
      setCompanyName('');
      setDomain('');
      setAdminEmail('');
      setPassword('');
      setShowAddForm(false);
      fetchTenants();
      loadStatsAndData();
    } catch (err: any) {
      // Show full validation message from server if available
      const msg = err.message || 'Failed to register tenant.';
      setError(msg);
    } finally {
      setCreatingTenant(false);
    }
  };


  const handleToggleTenant = async (id: string, currentStatus: boolean) => {
    setError('');
    try {
      await apiRequest(`/auth/tenants/${id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      setSuccess(`Tenant status updated!`);
      fetchTenants();
      loadStatsAndData();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle tenant activation.');
    }
  };

  const handleToggleModuleStatus = async (tenantId: string, moduleId: string) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/auth/tenants/${tenantId}/modules/${moduleId}/toggle-status`, {
        method: 'PATCH',
      });
      setSuccess('Module subscription status toggled!');
      fetchTenants();
      loadStatsAndData();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle module status.');
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setError('');
    try {
      await apiRequest(`/auth/system/templates/${editingTemplate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ subject: templateSubject, body: templateBody }),
      });
      setSuccess(`Template updated successfully!`);
      setEditingTemplate(null);
      fetchSystemData();
    } catch (err: any) {
      setError(err.message || 'Failed to update template.');
    }
  };

  // Stats
  const activeTenantsCount = tenants.filter(t => t.isActive).length;
  const suspendedTenantsCount = tenants.filter(t => !t.isActive).length;


  return (
    <div className="space-y-6">
      <HeroBanner
        eyebrow="Super Admin"
        title="Super Admin Console"
        subtitle="Manage platform tenants and catalogue subscriptions."
        actions={
          <>
            {activeTab === 'tenants' && (
              <button onClick={() => setShowAddForm(!showAddForm)} className="hrms-btn-hero-solid">
                <Plus size={17} />
                {showAddForm ? 'Cancel' : 'Register Tenant'}
              </button>
            )}
            <button
              onClick={() => {
                if (activeTab === 'tenants') fetchTenants();
                else if (activeTab === 'system') fetchSystemData();
                loadStatsAndData();
              }}
              className="hrms-btn-hero !px-3"
              title="Refresh Data"
              aria-label="Refresh Data"
            >
              <RefreshCw size={17} />
            </button>
          </>
        }
      />

      {success && <Banner kind="success">{success}</Banner>}

      {error && <Banner kind="error">{error}</Banner>}

      {tempCredentials && (
        <div className="p-5 bg-blue-50 border border-blue-200 rounded-[14px] shadow-md space-y-2">
          <h3 className="font-bold text-blue-900 text-lg flex items-center gap-2">
            <Mail size={18} />
            Temporary Credentials Generated
          </h3>
          <p className="text-sm text-blue-800">
            Please share these temporary details with the Tenant Admin:
          </p>
          <div className="font-mono text-sm bg-white p-3 rounded-lg border">
            <div><strong>Admin Email:</strong> {tempCredentials.email}</div>
            <div><strong>Temporary Password:</strong> {tempCredentials.pass}</div>
          </div>
        </div>
      )}
      <StatsCards activeTenantsCount={activeTenantsCount} suspendedTenantsCount={suspendedTenantsCount} logs={logs} />

      {activeTab === 'tenants' && (
        <div className="space-y-6">
          {showAddForm && (
            <RegisterTenantForm
              companyName={companyName} setCompanyName={setCompanyName}
              domain={domain} setDomain={setDomain}
              adminEmail={adminEmail} setAdminEmail={setAdminEmail}
              password={password} setPassword={setPassword}
              plan={plan} setPlan={setPlan}
              handleCreateTenant={handleCreateTenant}
              error={error}
              submitting={creatingTenant}
            />
          )}
          <TenantsTable
            loadingTenants={loadingTenants}
            tenants={tenants}
            handleToggleTenant={handleToggleTenant}
            handleToggleModuleStatus={handleToggleModuleStatus}
          />
        </div>
      )}

      {activeTab === 'modules' && <ModulesTab />}

      {/* System Settings & Logs disabled for now.
      {activeTab === 'system' && (
        <SystemTab
          logs={logs}
          templates={templates}
          editingTemplate={editingTemplate}
          setEditingTemplate={setEditingTemplate}
          templateSubject={templateSubject}
          setTemplateSubject={setTemplateSubject}
          templateBody={templateBody}
          setTemplateBody={setTemplateBody}
          handleSaveTemplate={handleSaveTemplate}
        />
      )}
      */}
    </div>
  );
}

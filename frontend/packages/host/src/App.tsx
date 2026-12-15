import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MemoryRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import SuperAdmin from './pages/SuperAdmin';
import PlatformOverview from './pages/super-admin/PlatformOverview';
import TenantAdmin from './pages/TenantAdmin';
import EmployeeDashboard from './pages/EmployeeDashboard';
import RagAssistantPage from './pages/ai/RagAssistantPage';
// AIDLC Agents UI disabled for now. To re-enable, uncomment this import and the /aidlc route below.
// import AidlcDashboardPage from './pages/ai/AidlcDashboardPage';
import { Lock } from 'lucide-react';
import { apiRequest } from './utils/api';
import AppHeader from './components/layout/AppHeader';
import AppSidebar from './components/layout/AppSidebar';
import { HomeRedirect, ProtectedRoute } from './components/routing/ProtectedRoute';
import { applyThemeColors, applyThemeFont, resetTheme } from './theme';

const Auth = lazy(() => import('auth/App'));

// Values every company had before choosing a theme; treat them as "not customised"
// so untouched tenants follow the default design tokens in styles.css.
const LEGACY_THEME_DEFAULTS = {
  primary: '#3b82f6',
  secondary: '#1e3a8a',
  fontFamily: 'inter, sans-serif',
};

// Each call gets a number; a slower, older request never overwrites a newer result
// (e.g. a theme arriving after the user has already signed out).
let themeRequestSeq = 0;

const parseThemeSettings = (raw: unknown): any => {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch {
    return null;
  }
};

const applyTenantTheme = async (userObj?: any) => {
  const seq = ++themeRequestSeq;
  try {
    const loggedInUser =
      userObj === null ? null : userObj || JSON.parse(sessionStorage.getItem('hrms.user') || 'null');

    // Platform users and signed-out screens use the default design, not a tenant's theme.
    if (!loggedInUser?.email || loggedInUser.role === 'super_admin') {
      resetTheme();
      return;
    }

    // Load the theme of the user's own company (resolved from the signed-in session), so
    // every employee sees the colour their tenant admin chose, whatever their email domain.
    let theme: any = null;
    try {
      const company = await apiRequest('/company/settings');
      theme = parseThemeSettings(company?.themeSettings);
    } catch {
      // Fall back to the public lookup by email domain.
      const domain = loggedInUser.email.split('@')[1];
      const response = await fetch(
        `${process.env.API_URL || 'http://localhost:4000/api'}/company/settings/theme?domain=${encodeURIComponent(domain)}`,
      );
      if (response.ok) theme = await response.json();
    }
    if (seq !== themeRequestSeq) return;
    // Swap the whole theme in one step (no flash of the default colours in between).
    resetTheme();
    if (!theme) return;

    const customised = (value: unknown, legacy: string) =>
      typeof value === 'string' && value.trim() !== '' && value.trim().toLowerCase() !== legacy;
    if (customised(theme.primary, LEGACY_THEME_DEFAULTS.primary)) {
      applyThemeColors(
        theme.primary,
        customised(theme.secondary, LEGACY_THEME_DEFAULTS.secondary) ? theme.secondary : undefined,
      );
    }
    if (customised(theme.fontFamily, LEGACY_THEME_DEFAULTS.fontFamily)) applyThemeFont(theme.fontFamily);
  } catch (err) {
    if (seq === themeRequestSeq) resetTheme();
    console.error('Failed to load tenant theme settings:', err);
  }
};

const getHomePathForRole = (role?: string) => {
  if (role === 'super_admin') return '/admin/dashboard';
  if (role === 'tenant_admin') return '/company/dashboard';
  return '/employee/home';
};

function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<any>(null);
  const [activeModules, setActiveModules] = useState<string[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const locationRef = useRef(location);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  const loadUser = () => {
    const userStr = sessionStorage.getItem('hrms.user');
    if (userStr) {
      setUser(JSON.parse(userStr));
    } else {
      setUser(null);
    }
  };

  const fetchAndStoreModules = async (userObj: any) => {
    if (!userObj) {
      sessionStorage.removeItem('hrms.modules');
      setActiveModules([]);
      return;
    }
    if (userObj.role === 'super_admin') {
      const all = ['attendance', 'payroll', 'leave', 'employees', 'auth'];
      sessionStorage.setItem('hrms.modules', all.join(','));
      setActiveModules(all);
      return;
    }
    try {
      const company = await apiRequest('/company/settings');
      const tenantModules = company.tenantModules || [];
      const filteredMods = tenantModules
        .filter((tm: any) => {
          return tm.status === 'active';
        })
        .map((tm: any) => tm.module.name.toLowerCase());

      sessionStorage.setItem('hrms.modules', filteredMods.join(','));
      setActiveModules(filteredMods);
    } catch (err) {
      console.error('Failed to load company modules:', err);
    }
  };

  useEffect(() => {
    loadUser();
    applyTenantTheme();
    const storedUser = sessionStorage.getItem('hrms.user');
    if (storedUser) {
      fetchAndStoreModules(JSON.parse(storedUser));
    }
    let lastSyncedUserJson = storedUser;

    const handleAuthSession = (e: any) => {
      sessionStorage.setItem('hrms.user', JSON.stringify(e.detail));
      lastSyncedUserJson = sessionStorage.getItem('hrms.user');
      loadUser();
      const updatedUser = e.detail;
      applyTenantTheme(updatedUser);
      fetchAndStoreModules(updatedUser);

      if (updatedUser?.role === 'super_admin') {
        navigate('/admin/dashboard');
      } else if (updatedUser?.role === 'tenant_admin') {
        navigate('/company/dashboard');
      } else {
        navigate('/employee/home');
      }
    };

    const handleLogout = () => {
      sessionStorage.clear();
      localStorage.setItem('hrms.loggedOut', 'true');
      setUser(null);
      setActiveModules([]);
      applyTenantTheme(null);
      navigate('/login');
    };

    const handleUnauthorized = () => {
      navigate('/unauthorized');
    };

    const handleModulesUpdated = () => {
      const storedModules = sessionStorage.getItem('hrms.modules') || '';
      setActiveModules(storedModules.split(',').map((m) => m.trim().toLowerCase()).filter(Boolean));
    };

    const syncStoredSession = () => {
      const rawUser = sessionStorage.getItem('hrms.user');
      if (!rawUser || rawUser === lastSyncedUserJson) return;

      let parsedUser: any;
      try {
        parsedUser = JSON.parse(rawUser);
      } catch {
        return;
      }
      if (!parsedUser?.role) return;

      lastSyncedUserJson = rawUser;
      loadUser();
      applyTenantTheme(parsedUser);
      void fetchAndStoreModules(parsedUser);

      if (['/', '/login', '/register'].includes(locationRef.current.pathname)) {
        navigate(getHomePathForRole(parsedUser.role), { replace: true });
      }
    };

    syncStoredSession();
    const sessionSyncInterval = window.setInterval(syncStoredSession, 500);

    // Pick up a colour the tenant admin changed while this tab was in the background.
    const refreshThemeOnFocus = () => {
      if (sessionStorage.getItem('hrms.user')) applyTenantTheme();
    };
    window.addEventListener('focus', refreshThemeOnFocus);

    window.addEventListener('hrms:auth-session', handleAuthSession);
    window.addEventListener('hrms:auth-logout', handleLogout);
    window.addEventListener('hrms:auth-unauthorized', handleUnauthorized);
    window.addEventListener('hrms:modules-updated', handleModulesUpdated);

    return () => {
      window.clearInterval(sessionSyncInterval);
      window.removeEventListener('focus', refreshThemeOnFocus);
      window.removeEventListener('hrms:auth-session', handleAuthSession);
      window.removeEventListener('hrms:auth-logout', handleLogout);
      window.removeEventListener('hrms:auth-unauthorized', handleUnauthorized);
      window.removeEventListener('hrms:modules-updated', handleModulesUpdated);
    };
  }, [navigate]);

  const handleSignOut = async () => {
    localStorage.setItem('hrms.loggedOut', 'true');
    try {
      await fetch(`${process.env.API_URL || 'http://localhost:4000/api'}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch (e) {
      console.error('Failed to clear cookie on backend during signout:', e);
    }
    window.dispatchEvent(new CustomEvent('hrms:auth-logout'));
  };

  const isPublicRoute = ['/login', '/register', '/403', '/unauthorized'].includes(location.pathname);


  if (isPublicRoute) {
    return (
      <div className="min-h-screen bg-[var(--app-bg)] flex items-center justify-center p-6 w-full">
        <Suspense fallback={<p className="text-slate-500">Loading auth screen...</p>}>
          <Routes>
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth />} />
            <Route path="/403" element={
              <div className="hrms-card w-full max-w-md p-10 text-center space-y-4">
                <Lock className="mx-auto text-rose-500 h-16 w-16" />
                <h1 className="text-2xl font-bold text-slate-800">403 - Access Denied</h1>
                <p className="text-slate-500 text-sm">You do not have the required permissions or subscriptions to view this page.</p>
                <button onClick={() => navigate('/')} className="hrms-btn-primary w-full">
                  Go to Dashboard
                </button>
              </div>
            } />
            <Route path="/unauthorized" element={
              <div className="hrms-card w-full max-w-md p-10 text-center space-y-4">
                <Lock className="mx-auto text-rose-500 h-16 w-16" />
                <h1 className="text-2xl font-bold text-slate-800">Access Denied</h1>
                <p className="text-slate-500 text-sm font-semibold text-rose-600">You are not allowed to visit this portal. Contact Admin.</p>
                <button onClick={() => {
                  localStorage.setItem('hrms.loggedOut', 'true');
                  navigate('/login');
                }} className="hrms-btn-primary w-full">
                  Back to Login
                </button>
              </div>
            } />
          </Routes>
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--app-bg)] text-slate-900 flex w-full">
      {user && (
        <AppSidebar
          user={user}
          activeModules={activeModules}
          pathname={location.pathname}
          onSignOut={handleSignOut}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          user={user}
          pathname={location.pathname}
          onSignOut={handleSignOut}
          onHome={() => navigate('/')}
          onToggleMenu={() => setMenuOpen((v) => !v)}
        />

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 min-h-[calc(100vh-66px)]">
          <Routes>
            {/* Super Admin Dashboard Routes */}
            <Route path="/admin/dashboard" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <PlatformOverview />
              </ProtectedRoute>
            } />
            <Route path="/admin/tenants" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdmin />
              </ProtectedRoute>
            } />
            <Route path="/admin/modules" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdmin />
              </ProtectedRoute>
            } />
            {/* System Settings & Logs disabled for now. To re-enable, uncomment this route, the sidebar
                item in AppSidebar.tsx and the SystemTab block in SuperAdmin.tsx.
            <Route path="/admin/system" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <SuperAdmin />
              </ProtectedRoute>
            } />
            */}
            <Route path="/admin/employees" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/admin/attendance" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/admin/leave" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/admin/payroll" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />

            {/* Tenant Admin Dashboard Routes */}
            <Route path="/company/dashboard" element={
              <ProtectedRoute allowedRoles={['tenant_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/employees" element={
              <ProtectedRoute allowedRoles={['tenant_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/modules" element={
              <ProtectedRoute allowedRoles={['tenant_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/settings" element={
              <ProtectedRoute allowedRoles={['tenant_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/reports" element={
              <ProtectedRoute allowedRoles={['tenant_admin']}>
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/attendance" element={
              <ProtectedRoute allowedRoles={['tenant_admin']} module="attendance">
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/leave" element={
              <ProtectedRoute allowedRoles={['tenant_admin']} module="leave">
                <TenantAdmin />
              </ProtectedRoute>
            } />
            <Route path="/company/payroll" element={
              <ProtectedRoute allowedRoles={['tenant_admin']} module="payroll">
                <TenantAdmin />
              </ProtectedRoute>
            } />

            {/* Employee Dashboard Routes */}
            <Route path="/employee/home" element={
              <ProtectedRoute allowedRoles={['employee']}>
                <EmployeeDashboard />
              </ProtectedRoute>
            } />
            <Route path="/employee/attendance" element={
              <ProtectedRoute allowedRoles={['employee']} module="attendance">
                <EmployeeDashboard />
              </ProtectedRoute>
            } />
            <Route path="/employee/leave" element={
              <ProtectedRoute allowedRoles={['employee']} module="leave">
                <EmployeeDashboard />
              </ProtectedRoute>
            } />
            <Route path="/employee/payroll" element={
              <ProtectedRoute allowedRoles={['employee']} module="payroll">
                <EmployeeDashboard />
              </ProtectedRoute>
            } />

            <Route path="/ai-assistant" element={
              <ProtectedRoute allowedRoles={['super_admin', 'tenant_admin', 'employee']}>
                <RagAssistantPage user={user} />
              </ProtectedRoute>
            } />
            {/* AIDLC Agents UI disabled for now.
            <Route path="/aidlc" element={
              <ProtectedRoute allowedRoles={['super_admin']}>
                <AidlcDashboardPage />
              </ProtectedRoute>
            } />
            */}

            <Route path="/" element={<HomeRedirect />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MemoryRouter>
      <MainLayout />
    </MemoryRouter>
  );
}

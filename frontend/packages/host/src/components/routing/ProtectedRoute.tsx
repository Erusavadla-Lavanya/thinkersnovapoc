import { Navigate, useLocation } from 'react-router-dom';

function HomeRedirect() {
  const userStr = sessionStorage.getItem('hrms.user');
  const location = useLocation();
  console.log('Host HomeRedirect: active hrms.user is:', userStr);
  if (!userStr) {
    return <Navigate to={`/login${location.search}`} replace />;
  }
  const user = JSON.parse(userStr);
  if (user.role === 'super_admin') {
    return <Navigate to="/admin/dashboard" replace />;
  } else if (user.role === 'tenant_admin') {
    return <Navigate to="/company/dashboard" replace />;
  } else if (user.role === 'employee') {
    return <Navigate to="/employee/home" replace />;
  }
  return <Navigate to="/login" replace />;
}

interface ProtectedRouteProps {
  allowedRoles: string[];
  module?: string;
  children: React.ReactNode;
}

function ProtectedRoute({ allowedRoles, module, children }: ProtectedRouteProps) {
  const userStr = sessionStorage.getItem('hrms.user');
  if (!userStr) {
    return <Navigate to="/login" replace />;
  }

  const user = JSON.parse(userStr);
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/403" replace />;
  }

  if (module && user.role !== 'super_admin') {
    const activeModulesStr = sessionStorage.getItem('hrms.modules') || '';
    const activeModules = activeModulesStr.split(',').map((m) => m.trim().toLowerCase());
    if (!activeModules.includes(module.toLowerCase())) {
      return <Navigate to="/403" replace />;
    }
  }

  return <>{children}</>;
}

export { HomeRedirect, ProtectedRoute };

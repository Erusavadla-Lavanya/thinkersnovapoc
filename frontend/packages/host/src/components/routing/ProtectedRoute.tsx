import { Navigate, useLocation } from 'react-router-dom';
import { homePathFor } from '../layout/navigation';

function HomeRedirect() {
  const userStr = sessionStorage.getItem('hrms.user');
  const location = useLocation();
  if (!userStr) {
    return <Navigate to={`/login${location.search}`} replace />;
  }
  const user = JSON.parse(userStr);
  return <Navigate to={user.role ? homePathFor(user.role) : '/login'} replace />;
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
  // A page of another role (an old link, a notification): go to this user's own home and stay signed in.
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={homePathFor(user.role)} replace />;
  }

  if (module && user.role !== 'super_admin') {
    const activeModulesStr = sessionStorage.getItem('hrms.modules');
    // The company's modules are still loading: show the page; the server checks the subscription anyway.
    if (activeModulesStr === null) return <>{children}</>;
    const activeModules = activeModulesStr.split(',').map((m) => m.trim().toLowerCase());
    if (!activeModules.includes(module.toLowerCase())) {
      return <Navigate to="/403" replace />;
    }
  }

  return <>{children}</>;
}

export { HomeRedirect, ProtectedRoute };

import { Menu, ChevronRight } from 'lucide-react';
import { ROLE_LABELS, displayNameFor, initialsFor } from './AppSidebar';

const PAGE_TITLES: Record<string, string> = {
  '/admin/dashboard': 'Platform Overview',
  '/admin/tenants': 'Tenants',
  '/admin/modules': 'Global Modules',
  '/admin/system': 'System Settings & Logs',
  '/admin/employees': 'Employees Directory',
  '/admin/attendance': 'Attendance Management',
  '/admin/leave': 'Leave Applications',
  '/admin/payroll': 'Payroll Processing',
  '/company/dashboard': 'Overview',
  '/company/employees': 'Employees Directory',
  '/company/modules': 'Module Subscriptions',
  '/company/settings': 'Settings & Customization',
  '/company/reports': 'Reports',
  '/company/attendance': 'Attendance Management',
  '/company/leave': 'Leave Applications',
  '/company/payroll': 'Payroll Processing',
  '/employee/home': 'Dashboard',
  '/employee/attendance': 'Attendance',
  '/employee/leave': 'Leaves',
  '/employee/payroll': 'Payroll',
  '/ai-assistant': 'AI HR Assistant',
  '/aidlc': 'AIDLC Agents',
};

interface AppHeaderProps {
  user: any;
  pathname: string;
  onSignOut: () => void;
  onHome: () => void;
  onToggleMenu: () => void;
}

// onSignOut stays in the props for callers; sign out now lives only in the sidebar.
export default function AppHeader({ user, pathname, onHome, onToggleMenu }: AppHeaderProps) {
  const title = PAGE_TITLES[pathname];

  return (
    <header className="sticky top-0 z-20 flex h-[66px] shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-white px-4 md:px-7 select-none">
      <div className="flex min-w-0 items-center gap-3">
        {user && (
          <button
            onClick={onToggleMenu}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
        )}
        <nav className="flex min-w-0 items-center gap-1.5 text-[13.5px]" aria-label="Breadcrumb">
          <button onClick={onHome} className="text-slate-400 transition hover:text-slate-600">
            Dashboard
          </button>
          {title && title !== 'Dashboard' && (
            <>
              <ChevronRight size={14} className="text-slate-300" />
              <span className="truncate font-medium text-slate-800">{title}</span>
            </>
          )}
        </nav>
      </div>

      {user && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5" title={`${user.email} · ${ROLE_LABELS[user.role] || user.role}`}>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-[12px] font-bold text-white ring-2 ring-white shadow">
              {initialsFor(user.email)}
            </span>
            <span className="hidden max-w-[200px] truncate text-[15px] font-semibold text-slate-900 md:block">
              {displayNameFor(user.email) || user.email}
            </span>
          </div>
        </div>
      )}
    </header>
  );
}

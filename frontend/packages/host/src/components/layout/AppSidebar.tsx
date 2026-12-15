import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Blocks,
  Settings,
  Users,
  Clock,
  CalendarDays,
  DollarSign,
  FileBarChart,
  UserCircle,
  Bot,
  // Cpu, // used by the disabled AIDLC Agents menu item
  LogOut,
  X,
  type LucideIcon,
} from 'lucide-react';
import logo from '../../assets/aithinkers-logo.png';

interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Extra paths that also mark this item active. */
  alsoActive?: string[];
  /** Only shown when this module is active for the tenant. */
  module?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const SECTIONS: Record<string, NavSection[]> = {
  super_admin: [
    {
      title: 'Admin Dashboard',
      items: [
        { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Tenants', path: '/admin/tenants', icon: Building2 },
        { label: 'Global Modules', path: '/admin/modules', icon: Blocks },
        // System Settings & Logs disabled for now (route is commented out in App.tsx).
        // { label: 'System Settings & Logs', path: '/admin/system', icon: Settings },
      ],
    },
    {
      title: 'Functional Modules',
      items: [
        { label: 'Employees Directory', path: '/admin/employees', icon: Users },
        { label: 'Attendance Management', path: '/admin/attendance', icon: Clock },
        { label: 'Leave Applications', path: '/admin/leave', icon: CalendarDays },
        { label: 'Payroll Processing', path: '/admin/payroll', icon: DollarSign },
      ],
    },
  ],
  tenant_admin: [
    {
      title: 'Company Dashboard',
      items: [
        { label: 'Overview', path: '/company/dashboard', icon: LayoutDashboard },
        { label: 'Employees Directory', path: '/company/employees', icon: Users },
        { label: 'Module Subscriptions', path: '/company/modules', icon: Blocks },
        { label: 'Settings & Customization', path: '/company/settings', icon: Settings },
        { label: 'Reports', path: '/company/reports', icon: FileBarChart },
        { label: 'Attendance Management', path: '/company/attendance', icon: Clock, module: 'attendance' },
        { label: 'Leave Applications', path: '/company/leave', icon: CalendarDays, module: 'leave' },
        { label: 'Payroll Processing', path: '/company/payroll', icon: DollarSign, module: 'payroll' },
      ],
    },
  ],
  employee: [
    {
      title: 'Employee Dashboard',
      items: [
        { label: 'Dashboard', path: '/employee/home', icon: UserCircle },
        { label: 'Attendance', path: '/employee/attendance', icon: Clock, module: 'attendance' },
        { label: 'Leaves', path: '/employee/leave', icon: CalendarDays, module: 'leave' },
        { label: 'Payroll', path: '/employee/payroll', icon: DollarSign, module: 'payroll' },
      ],
    },
  ],
};

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  tenant_admin: 'Company Admin',
  employee: 'Employee',
};

export function initialsFor(email?: string) {
  const name = (email || '?').split('@')[0];
  const parts = name.split(/[._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || '?') + (parts[1]?.[0] || '')).toUpperCase();
}

export function displayNameFor(email?: string) {
  const name = (email || '').split('@')[0];
  return name
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

function NavButton({ item, active, onSelect }: { item: NavItem; active: boolean; onSelect: (path: string) => void }) {
  const Icon = item.icon;
  return (
    <button
      onClick={() => onSelect(item.path)}
      className={`w-full rounded-[10px] px-3.5 py-2.5 text-left text-[14.5px] transition flex items-center gap-3 ${
        active
          ? 'bg-primary/10 text-primary font-semibold'
          : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
      }`}
      aria-current={active ? 'page' : undefined}
    >
      <Icon size={19} strokeWidth={1.8} className={active ? 'text-primary' : 'text-slate-500'} />
      <span className="truncate">{item.label}</span>
    </button>
  );
}

interface AppSidebarProps {
  user: any;
  activeModules: string[];
  pathname: string;
  onSignOut: () => void;
  open: boolean;
  onClose: () => void;
}

export default function AppSidebar({ user, activeModules, pathname, onSignOut, open, onClose }: AppSidebarProps) {
  const navigate = useNavigate();
  const sections = SECTIONS[user.role] || [];

  const select = (path: string) => {
    navigate(path);
    onClose();
  };

  const isActive = (item: NavItem) => pathname === item.path || !!item.alsoActive?.includes(pathname);

  return (
    <>
      {/* Mobile backdrop */}
      {open && <div className="fixed inset-0 z-30 bg-slate-900/30 md:hidden" onClick={onClose} />}

      <nav
        className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col border-r border-[var(--border)] bg-white transition-transform duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } select-none`}
      >
        <div className="flex h-[66px] shrink-0 items-center justify-between px-6 border-b border-[var(--border)]">
          <button onClick={() => select('/')} className="flex items-center gap-2" aria-label="Home">
            <img src={logo} alt="AiThinkers" className="h-[22px] w-auto object-contain" />
            <span className="text-[16px] font-bold tracking-tight text-slate-900">HRMS</span>
          </button>
          <button onClick={onClose} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 md:hidden" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {sections.map((section) => {
            const items = section.items.filter((item) => !item.module || activeModules.includes(item.module));
            return (
              <div key={section.title} className="space-y-0.5">
                {sections.length > 1 && (
                  <div className="px-3.5 pb-1.5 pt-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    {section.title}
                  </div>
                )}
                {items.map((item) => (
                  <NavButton key={item.path} item={item} active={isActive(item)} onSelect={select} />
                ))}
              </div>
            );
          })}

          <div className="space-y-0.5 border-t border-[var(--border)] pt-4">
            <NavButton
              item={{ label: 'AI HR Assistant', path: '/ai-assistant', icon: Bot }}
              active={pathname === '/ai-assistant'}
              onSelect={select}
            />
            {/* AIDLC Agents menu item disabled for now (route is commented out in App.tsx).
            {user.role === 'super_admin' && (
              <NavButton
                item={{ label: 'AIDLC Agents', path: '/aidlc', icon: Cpu }}
                active={pathname === '/aidlc'}
                onSelect={select}
              />
            )}
            */}
          </div>
        </div>

        <div className="shrink-0 border-t border-[var(--border)] p-3">
          <div className="flex items-center gap-3 rounded-lg px-2.5 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-secondary text-xs font-bold text-white shadow-sm">
              {initialsFor(user.email)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold text-slate-900" title={user.email}>
                {displayNameFor(user.email) || user.email}
              </div>
              <div className="truncate text-[11px] text-slate-500">{ROLE_LABELS[user.role] || user.role}</div>
            </div>
            <button
              onClick={onSignOut}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}

import {
  LayoutDashboard,
  Building2,
  Blocks,
  Settings,
  Users,
  Clock,
  Calendar,
  DollarSign,
  FileBarChart,
  User,
  File,
  Monitor,
  Star,
  CircleHelp,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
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

/** The nine menu items of the design; each role's pages show its own data. Employees have no Assets or Performance pages. */
const mainSection = (paths: { home: string; base: string; leave: string; team: string }): NavSection => ({
  title: '',
  items: [
    { label: 'Dashboard', path: paths.home, icon: LayoutDashboard },
    { label: 'My Profile', path: '/profile', icon: User },
    { label: 'Attendance', path: `${paths.base}/attendance`, icon: Clock, module: 'attendance' },
    { label: 'Leaves', path: paths.leave, icon: Calendar, module: 'leave' },
    { label: 'Payroll', path: `${paths.base}/payroll`, icon: DollarSign, module: 'payroll' },
    { label: 'Documents', path: `${paths.base}/documents`, icon: File },
    { label: 'Assets', path: `${paths.base}/assets`, icon: Monitor },
    { label: 'Performance', path: `${paths.base}/performance`, icon: Star },
    { label: 'My Team', path: paths.team, icon: Users },
  ],
});

/** Where the admin pages of a role live. */
export const adminBase = (role?: string) => (role === 'super_admin' ? '/admin' : '/company');
export const isAdmin = (role?: string) => role === 'super_admin' || role === 'tenant_admin';
export const homePathFor = (role?: string) => (isAdmin(role) ? `${adminBase(role)}/dashboard` : '/employee/home');

const withoutItems = (section: NavSection, labels: string[]): NavSection => ({ ...section, items: section.items.filter((item) => !labels.includes(item.label)) });

const adminSection = (base: string) => mainSection({ home: `${base}/dashboard`, base, leave: `${base}/leave`, team: `${base}/employees` });

export const SECTIONS: Record<string, NavSection[]> = {
  // Own data only.
  employee: [withoutItems(mainSection({ home: '/employee/home', base: '/employee', leave: '/employee/leave', team: '/employee/team' }), ['Assets', 'Performance'])],
  // Their company.
  tenant_admin: [
    adminSection('/company'),
    {
      title: 'Company Management',
      items: [
        { label: 'Module Subscriptions', path: '/company/modules', icon: Blocks },
        { label: 'Reports', path: '/company/reports', icon: FileBarChart },
      ],
    },
  ],
  // All companies.
  super_admin: [
    adminSection('/admin'),
    {
      title: 'Platform Management',
      items: [
        { label: 'Tenants', path: '/admin/tenants', icon: Building2 },
        { label: 'Global Modules', path: '/admin/modules', icon: Blocks },
        // System Settings & Logs disabled for now (route is commented out in App.tsx).
        // { label: 'System Settings & Logs', path: '/admin/system', icon: Settings },
      ],
    },
  ],
};

/** The design calls the AI HR assistant "Help". */
export const helpItem: NavItem = { label: 'Help', path: '/ai-assistant', icon: CircleHelp };

/** A company admin sets up the company here; everybody else their own account. */
export const settingsItemFor = (role: string): NavItem => ({ label: 'Settings', path: role === 'tenant_admin' ? '/company/settings' : '/settings', icon: Settings });

/** Menu items this user can open; also searched from the header. */
export const menuItemsFor = (role: string, activeModules: string[]): NavItem[] => [
  ...(SECTIONS[role] || []).flatMap((s) => s.items).filter((item) => !item.module || activeModules.includes(item.module)),
  helpItem,
  settingsItemFor(role),
];

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  tenant_admin: 'Company Admin',
  employee: 'Employee',
};

export function displayNameFor(email?: string) {
  const name = (email || '').split('@')[0];
  return name
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

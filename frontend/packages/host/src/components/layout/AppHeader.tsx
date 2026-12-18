import { Menu, ChevronRight } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import HeaderTools from './HeaderTools';
import { menuItemsFor, ROLE_LABELS } from './navigation';
import type { Identity } from './useIdentity';

/** The menu label of the open page, so the header always says the same as the menu. */
function titleOf(pathname: string, role: string, activeModules: string[]) {
  if (/\/employees\/.+\/profile$/.test(pathname)) return 'Employee Profile';
  return menuItemsFor(role, activeModules).find((item) => item.path === pathname)?.label;
}

interface AppHeaderProps {
  user: any;
  identity: Identity;
  activeModules: string[];
  pathname: string;
  onSignOut: () => void;
  onHome: () => void;
  onToggleMenu: () => void;
}

// onSignOut stays in the props for callers; sign out now lives only in the sidebar.
export default function AppHeader({ user, identity, activeModules, pathname, onHome, onToggleMenu }: AppHeaderProps) {
  const title = user && titleOf(pathname, user.role, activeModules);

  return (
    <header className="sticky top-0 z-20 flex h-[54px] shrink-0 items-center justify-between gap-4 border-b border-[var(--border)] bg-white px-4 md:px-[22px] select-none">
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
        <nav className="flex min-w-0 items-center gap-1.5 text-[11.5px]" aria-label="Breadcrumb">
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
        <div className="flex shrink-0 items-center gap-3">
          <HeaderTools email={user.email} role={user.role} activeModules={activeModules} />
          <div className="flex items-center gap-2.5" title={`${user.email} · ${ROLE_LABELS[user.role] || user.role}`}>
            <Avatar src={identity.photo} name={identity.name} className="h-[24px] w-[24px] rounded-full text-[10px] ring-2 ring-primary" />
            <span className="hidden max-w-[200px] truncate text-[13px] font-bold text-slate-900 md:block">{identity.name}</span>
          </div>
        </div>
      )}
    </header>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import logo from '../../assets/aithinkers-logo.png';
import { SECTIONS, helpItem, isAdmin, settingsItemFor, type NavItem } from './navigation';
import type { Identity } from './useIdentity';

function NavButton({ item, active, compact, onSelect }: { item: NavItem; active: boolean; compact: boolean; onSelect: (path: string) => void }) {
  const Icon = item.icon;
  return (
    <button
      onClick={() => onSelect(item.path)}
      className={`w-full rounded-[10px] px-3 py-2 text-left text-[13px] transition flex items-center gap-3 ${compact ? 'md:justify-center' : ''} ${
        active
          ? 'bg-blue-50 text-primary font-semibold'
          : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
      }`}
      title={compact ? item.label : undefined}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
    >
      <Icon size={17} strokeWidth={1.8} className={active ? 'text-primary' : 'text-slate-500'} />
      <span className={`truncate ${compact ? 'md:hidden' : ''}`}>{item.label}</span>
    </button>
  );
}

interface AppSidebarProps {
  user: any;
  identity: Identity;
  activeModules: string[];
  pathname: string;
  onSignOut: () => void;
  open: boolean;
  onClose: () => void;
}

export default function AppSidebar({ user, identity, activeModules, pathname, onSignOut, open, onClose }: AppSidebarProps) {
  const navigate = useNavigate();
  const sections = SECTIONS[user.role] || [];
  const [compact, setCompact] = useState(false); // icons only, on wide screens
  const hidden = compact ? 'md:hidden' : '';
  const settingsItem = settingsItemFor(user.role);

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
        className={`fixed inset-y-0 left-0 z-40 flex w-[240px] shrink-0 flex-col border-r border-[var(--border)] bg-white transition-[transform,width] duration-200 ${
          compact ? 'md:w-[60px]' : isAdmin(user.role) ? 'md:w-[220px]' : 'md:w-[208px]'
        } md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } select-none`}
      >
        <div className={`flex h-[54px] shrink-0 items-center gap-2.5 border-b border-[var(--border)] px-4 ${compact ? 'md:justify-center' : ''}`}>
          <button onClick={() => setCompact(!compact)} className="hidden rounded-md p-1 text-slate-500 hover:bg-slate-100 md:block" aria-label={compact ? 'Expand menu' : 'Collapse menu'}>
            <Menu size={17} />
          </button>
          <button onClick={() => select('/')} className={`flex items-center gap-1.5 ${hidden}`} aria-label="Home">
            <img src={logo} alt="AiThinkers" className="h-[21px] w-auto object-contain" />
            <span className="text-[13.5px] font-bold tracking-tight text-slate-900">HRMS</span>
          </button>
          <button onClick={onClose} className="ml-auto rounded-md p-1 text-slate-400 hover:bg-slate-100 md:hidden" aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4">
          {sections.map((section) => {
            const items = section.items.filter((item) => !item.module || activeModules.includes(item.module));
            return (
              <div key={section.title} className="space-y-0.5">
                {section.title && sections.length > 1 && (
                  <div className={`px-3 pb-1.5 pt-1 ${hidden} text-[10.5px] font-bold uppercase tracking-wider text-slate-400`}>
                    {section.title}
                  </div>
                )}
                {items.map((item) => (
                  <NavButton key={item.path} item={item} compact={compact} active={isActive(item)} onSelect={select} />
                ))}
              </div>
            );
          })}
        </div>

        <div className="shrink-0 border-t border-[var(--border)] px-2 pb-1 pt-2">
          <div className="space-y-0.5">
            <NavButton
              item={helpItem}
              compact={compact}
              active={pathname === '/ai-assistant'}
              onSelect={select}
            />
            <NavButton item={settingsItem} compact={compact} active={isActive(settingsItem)} onSelect={select} />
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

        <div className="shrink-0 px-2 pb-3">
          <div className={`flex items-center gap-2.5 px-2.5 py-1.5 ${compact ? 'md:flex-col md:px-0' : ''}`}>
            <Avatar src={identity.photo} name={identity.name} className="h-7 w-7 shrink-0 rounded-full text-[10px]" />
            <div className={`min-w-0 flex-1 ${hidden}`}>
              <div className="truncate text-[12px] font-bold text-slate-900" title={user.email}>{identity.name}</div>
              <div className="truncate text-[10.5px] text-slate-400">{identity.subtitle}</div>
            </div>
            <button
              onClick={onSignOut}
              className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </nav>
    </>
  );
}

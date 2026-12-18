import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Search, Settings } from 'lucide-react';
import { timeAgo } from '../../utils/time';
import { menuItemsFor, settingsItemFor } from './navigation';
import { useNotifications } from './useNotifications';

const POPUP = 'absolute right-0 top-[calc(100%+8px)] z-30 rounded-[12px] border border-[var(--border)] bg-white shadow-lg';

/** Header tools of the design: search (finds pages of the menu), notifications and settings. */
export default function HeaderTools({ email, role, activeModules }: { email: string; role: string; activeModules: string[] }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const bell = useRef<HTMLDivElement>(null);
  const { items, unread, markRead } = useNotifications(email, role, activeModules.includes('leave'));
  const term = query.trim().toLowerCase();
  const results = term ? menuItemsFor(role, activeModules).filter((item) => item.label.toLowerCase().includes(term)) : [];

  useEffect(() => {
    if (!bellOpen) return undefined;
    const close = (e: MouseEvent) => !bell.current?.contains(e.target as Node) && setBellOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [bellOpen]);

  const open = (path: string) => {
    setQuery('');
    setBellOpen(false);
    navigate(path);
  };
  const toggleBell = () => {
    if (!bellOpen && unread > 0) markRead();
    setBellOpen(!bellOpen);
  };

  return (
    <>
      <form
        role="search"
        className="relative hidden lg:block"
        onSubmit={(e) => {
          e.preventDefault();
          if (results[0]) open(results[0].path);
        }}
        onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
      >
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="hrms-input w-[204px] !bg-slate-50 !py-1.5 !pl-8 !text-[12.5px]"
          placeholder="Search..."
          aria-label="Search pages"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {term && (
          <div className={`${POPUP} w-full py-1.5`}>
            {results.map((item) => (
              <button key={item.path} type="button" onClick={() => open(item.path)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-slate-700 hover:bg-slate-50">
                <item.icon size={15} className="text-slate-400" /> {item.label}
              </button>
            ))}
            {results.length === 0 && <p className="px-3 py-2 text-[12.5px] text-slate-400">No page found</p>}
          </div>
        )}
      </form>

      <div ref={bell} className="relative">
        <button type="button" onClick={toggleBell} aria-label={`Notifications, ${unread} unread`} aria-expanded={bellOpen} className="relative rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
          <Bell size={17} strokeWidth={1.8} />
          {unread > 0 && <span className="absolute right-1 top-1 h-[7px] w-[7px] rounded-full border border-white bg-rose-500" />}
        </button>
        {bellOpen && (
          <div className={`${POPUP} max-h-[360px] w-[290px] overflow-y-auto py-1.5`}>
            {items.map((n) => (
              <button key={n.id} type="button" onClick={() => open(n.path)} className="block w-full px-4 py-2.5 text-left hover:bg-slate-50">
                <span className="block text-[12.5px] font-medium text-slate-800">{n.text}</span>
                <span className="text-[11px] text-slate-400">{timeAgo(n.at)}</span>
              </button>
            ))}
            {items.length === 0 && <p className="px-4 py-3 text-center text-[12.5px] text-slate-500">No notifications in the last 30 days.</p>}
          </div>
        )}
      </div>

      <button type="button" onClick={() => open(settingsItemFor(role).path)} aria-label="Settings" className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 sm:block">
        <Settings size={17} strokeWidth={1.8} />
      </button>
    </>
  );
}

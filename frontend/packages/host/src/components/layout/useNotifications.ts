import { useCallback, useEffect, useState } from 'react';
import { apiRequest, ownRequest } from '../../utils/api';
import { adminBase, isAdmin } from './navigation';

interface Notification {
  id: string;
  text: string;
  at: string;
  path: string;
}

const MONTH = 30 * 86_400_000;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Admins: the newest leave requests that wait for a decision. */
async function loadForAdmin(role: string, hasLeave: boolean): Promise<Notification[]> {
  if (!hasLeave) return [];
  const { leave } = await apiRequest('/dashboard/organization');
  return leave.requests.map((r: any) => ({
    id: `request-${r.id}`,
    text: `${r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : 'An employee'} asked for leave from ${day(r.startDate)}`,
    at: r.createdAt,
    path: `${adminBase(role)}/leave`,
  }));
}

/** Employees: their own records of the last 30 days, leave decisions and new company documents. */
async function load(hasLeave: boolean): Promise<Notification[]> {
  const [leaves, documents] = await Promise.all([
    hasLeave ? ownRequest('/leave').catch(() => []) : [],
    ownRequest('/rag/documents').catch(() => []),
  ]);
  const items: Notification[] = [
    ...leaves
      .filter((l: any) => l.status !== 'pending')
      .map((l: any) => ({
        id: `leave-${l.id}-${l.status}`, text: `Your ${l.type} leave from ${day(l.startDate)} was ${l.status}`, at: l.updatedAt, path: '/employee/leave',
      })),
    ...documents.map((d: any) => ({ id: `doc-${d.id}`, text: `New document: ${d.title}`, at: d.createdAt, path: '/employee/documents' })),
  ];
  return items
    .filter((n) => Date.now() - new Date(n.at).getTime() < MONTH)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** Notifications for the bell. "Read" is remembered in this browser, per user. */
export function useNotifications(email: string, role: string, hasLeave: boolean, enabled = true) {
  const key = `hrms.notificationsRead.${email}`;
  const [items, setItems] = useState<Notification[]>([]);
  const [readAt, setReadAt] = useState(() => localStorage.getItem(key) || '');

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    (isAdmin(role) ? loadForAdmin(role, hasLeave) : load(hasLeave))
      .then((list) => !cancelled && setItems(list))
      .catch(() => undefined);
    setReadAt(localStorage.getItem(key) || '');
    return () => {
      cancelled = true;
    };
  }, [enabled, hasLeave, key, role]);

  const markRead = useCallback(() => {
    const now = new Date().toISOString();
    localStorage.setItem(key, now);
    setReadAt(now);
  }, [key]);

  return { items, unread: items.filter((n) => new Date(n.at).toISOString() > readAt).length, markRead };
}

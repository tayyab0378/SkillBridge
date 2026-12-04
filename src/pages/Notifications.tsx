
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CalendarPlus, MessageCircle, Star, RefreshCcw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/api';
import type { Notification } from '@/types/db';
import { timeAgo } from '@/lib/format';
import Spinner from '@/components/Spinner';
import EmptyState from '@/components/EmptyState';

const ICONS: Record<string, typeof Bell> = {
  session_request: CalendarPlus,
  session_update: RefreshCcw,
  message: MessageCircle,
  feedback: Star,
};

const STYLES: Record<string, string> = {
  session_request: 'bg-sage-light text-forest',
  session_update: 'bg-sage-light text-forest',
  message: 'bg-mint/40 text-forest',
  feedback: 'bg-amber-50 text-warning',
};

export default function Notifications() {
  const { profile } = useAuth();
  const [items, setItems] = useState<Notification[] | null>(null);

  useEffect(() => {
    if (!profile) return;
    fetchNotifications(profile.id).then(setItems).catch(() => setItems([]));
  }, [profile]);

    const markOne = async (n: Notification) => {
    if (n.is_read) return;
    setItems((prev) => prev?.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)) ?? null);
    try { await markNotificationRead(n.id); } catch { /* refetch on next visit */ }
  };

  const markAll = async () => {
    if (!profile) return;
    setItems((prev) => prev?.map((x) => ({ ...x, is_read: true })) ?? null);
    try { await markAllNotificationsRead(profile.id); } catch { /* refetch on next visit */ }
  };

  if (!profile || items === null) {
    return <div className="flex justify-center py-16"><Spinner className="h-8 w-8" /></div>;
  }

  const unread = items.filter((n) => !n.is_read).length;
  const linkFor = (n: Notification) => (n.type === 'message' ? '/chat' : n.type === 'feedback' ? '/feedback' : '/sessions');

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-charcoal-soft">{unread > 0 ? unread + ' unread' : 'You are all caught up.'}</p>
        </div>
        {unread > 0 && (
          <button className="btn-secondary" onClick={markAll}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Bell} title="No notifications yet" description="Requests, messages, and reviews will show up here." />
        </div>
      ) : (
        <div className="mt-6 grid gap-3">
          {items.map((n) => {
            const Icon = ICONS[n.type] ?? Bell;
            const inner = (
              <div className={"card flex items-start gap-4 p-4 transition-colors " + (!n.is_read ? '!border-mint bg-sage-light/40' : '')}>
                <span className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + (STYLES[n.type] ?? 'bg-sage-light text-forest')}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={"text-sm leading-relaxed [overflow-wrap:anywhere] " + (!n.is_read ? 'font-semibold text-charcoal' : 'text-charcoal-soft')}>{n.message}</p>
                  <p className="mt-1 text-xs text-charcoal-muted">{timeAgo(n.created_at)}</p>
                </div>
                {!n.is_read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-forest" />}
              </div>
            );
            return n.is_read ? (
              <div key={n.id} onClick={() => markOne(n)}>{inner}</div>
            ) : (
              <Link key={n.id} to={linkFor(n)} onClick={() => markOne(n)} className="block">{inner}</Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

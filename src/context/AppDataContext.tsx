import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Notification } from '@/types/db';

interface AppDataContextValue {
  notifications: Notification[];
  unreadNotifications: number;
  unreadMessages: number;
  refreshNotifications: () => void;
  refreshUnread: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const refreshNotifications = useCallback(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30)
      .then(({ data }) => setNotifications(data ?? []));
  }, [userId]);

  const refreshUnread = useCallback(() => {
    if (!userId) {
      setUnreadMessages(0);
      return;
    }
    (async () => {
      const { data: convs } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('student_id', userId);
      const ids = (convs ?? []).map((c) => c.conversation_id);
      if (ids.length === 0) {
        setUnreadMessages(0);
        return;
      }
      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .in('conversation_id', ids)
        .neq('sender_id', userId)
        .is('read_at', null);
      setUnreadMessages(count ?? 0);
    })();
  }, [userId]);

  useEffect(() => {
    refreshNotifications();
    refreshUnread();
  }, [refreshNotifications, refreshUnread]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel('app-data-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: 'user_id=eq.' + userId }, () => refreshNotifications())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => refreshUnread())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refreshNotifications, refreshUnread]);

  const unreadNotifications = notifications.filter((n) => !n.is_read).length;

  return (
    <AppDataContext.Provider
      value={{ notifications, unreadNotifications, unreadMessages, refreshNotifications, refreshUnread }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider');
  return ctx;
}

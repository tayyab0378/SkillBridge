import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  BookOpen,
  CalendarDays,
  MessageCircle,
  Sparkles,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  CheckCheck,
} from 'lucide-react';
import Logo from '@/components/Logo';
import Avatar from '@/components/Avatar';
import { useAuth } from '@/context/AuthContext';
import { useAppData } from '@/context/AppDataContext';
import { markAllNotificationsRead, markNotificationRead } from '@/lib/api';
import { timeAgo } from '@/lib/format';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/explore', label: 'Explore Skills', icon: Compass },
  { to: '/explore-students', label: 'Explore Students', icon: Compass },
  { to: '/my-skills', label: 'My Skills', icon: BookOpen },
  { to: '/sessions', label: 'Sessions', icon: CalendarDays },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'My Profile', icon: User },
];

export default function AppLayout({ children }: { children?: ReactNode }) {
  const { profile, logout } = useAuth();
  const { notifications, unreadNotifications, unreadMessages, refreshNotifications } = useAppData();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  if (!profile) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleMarkAll = async () => {
    await markAllNotificationsRead(profile.id);
    refreshNotifications();
  };

  const handleOpenNotification = async (id: string, isRead: boolean) => {
    if (!isRead) {
      await markNotificationRead(id);
      refreshNotifications();
    }
  };

  const latest = notifications.slice(0, 5);

  const nav = (
    <nav aria-label="Main navigation" className="flex min-w-0 flex-wrap items-center justify-center gap-1.5">
      {navItems.map(({ to, label, icon: Icon }) => {
        const badge = to === '/chat' ? unreadMessages : to === '/notifications' ? unreadNotifications : 0;
        return (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `inline-flex min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                isActive ? 'bg-sage text-forest' : 'text-charcoal-soft hover:bg-sage-light/60 hover:text-charcoal'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
            {badge > 0 && (
              <span className="rounded-full bg-forest px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{badge}</span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen w-full min-w-0 bg-ivory">
      <header className="sticky top-0 z-40 w-full border-b border-line bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex min-h-16 w-full max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="min-w-0 shrink-0">
            <Logo to="/dashboard" />
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setBellOpen((value) => !value)}
                className="relative rounded-xl p-2 text-charcoal transition-colors hover:bg-sage-light"
                aria-label="Notifications"
                aria-expanded={bellOpen}
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-error" />
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-cardHover">
                  <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <p className="text-sm font-semibold text-charcoal">Notifications</p>
                    <button onClick={handleMarkAll} className="flex items-center gap-1 text-xs font-semibold text-forest">
                      <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                    </button>
                  </div>
                  {latest.length === 0 && <p className="px-3 py-4 text-sm text-charcoal-soft">No notifications yet.</p>}
                  {latest.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => handleOpenNotification(n.id, n.is_read)}
                      className={`block w-full rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-sage-light/60 ${n.is_read ? '' : 'bg-sage-light/40'}`}
                    >
                      <p className="text-sm font-semibold text-charcoal">{n.title}</p>
                      <p className="break-words text-xs text-charcoal-soft">{n.message}</p>
                      <p className="mt-0.5 text-xs text-charcoal-muted">{timeAgo(n.created_at)}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden min-w-0 items-center gap-2 sm:flex">
              <Avatar name={profile.full_name} url={profile.avatar_url} size="sm" />
              <span className="max-w-36 truncate text-sm font-semibold text-charcoal">{profile.full_name}</span>
            </div>
            <button
              onClick={handleLogout}
              className="hidden items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-charcoal-soft transition-colors hover:bg-sage-light hover:text-charcoal sm:inline-flex"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">Log out</span>
            </button>
            <button
              onClick={() => setMenuOpen((value) => !value)}
              className="rounded-xl p-2 text-charcoal transition-colors hover:bg-sage-light lg:hidden"
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div className="hidden border-t border-line px-4 py-2.5 lg:block">
          <div className="mx-auto w-full max-w-[1600px]">{nav}</div>
        </div>

        {menuOpen && (
          <div className="border-t border-line bg-white px-3 py-3 lg:hidden">
            <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-1">
              <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {navItems.map(({ to, label, icon: Icon }) => {
                  const badge = to === '/chat' ? unreadMessages : to === '/notifications' ? unreadNotifications : 0;
                  return (
                    <NavLink
                      key={to}
                      to={to}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                          isActive ? 'bg-sage text-forest' : 'text-charcoal-soft hover:bg-sage-light/60 hover:text-charcoal'
                        }`
                      }
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      <span className="min-w-0 flex-1">{label}</span>
                      {badge > 0 && <span className="rounded-full bg-forest px-2 py-0.5 text-xs font-bold text-white">{badge}</span>}
                    </NavLink>
                  );
                })}
              </nav>
              <div className="mt-2 flex items-center justify-between border-t border-line px-3 pt-3 sm:hidden">
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar name={profile.full_name} url={profile.avatar_url} size="sm" />
                  <span className="truncate text-sm font-semibold text-charcoal">{profile.full_name}</span>
                </div>
                <button onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-charcoal-soft hover:bg-sage-light">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="w-full min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        <div className="mx-auto w-full min-w-0 max-w-[1600px]">{children ?? <Outlet />}</div>
      </main>
    </div>
  );
}

import { NavLink, Link, Outlet } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Logo from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';

const links = [
  { to: '/explore', label: 'Explore Skills' },
  { to: '/explore-students', label: 'Students' },
  { to: '/blog', label: 'Blog' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export default function PublicLayout({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { profile } = useAuth();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
      isActive ? 'bg-sage-light text-forest' : 'text-charcoal-soft hover:text-charcoal'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4 md:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={navClass}>
                {l.label}
              </NavLink>
            ))}
            {profile ? (
              <Link to="/dashboard" className="btn-primary ml-2">
                My Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-charcoal-soft transition-colors hover:text-charcoal">
                  Log in
                </Link>
                <Link to="/register" className="btn-primary ml-2">
                  Create Account
                </Link>
              </>
            )}
          </nav>
          <button
            className="rounded-lg p-2 text-charcoal transition-colors hover:bg-sage-light lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <nav className="border-t border-line bg-white px-4 py-3 lg:hidden">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-sage-light"
              >
                {l.label}
              </Link>
            ))}
            {profile ? (
              <Link to="/dashboard" onClick={() => setOpen(false)} className="btn-primary mt-2 w-full">
                My Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="block rounded-lg px-4 py-2.5 text-sm font-semibold text-charcoal hover:bg-sage-light">
                  Log in
                </Link>
                <Link to="/register" onClick={() => setOpen(false)} className="btn-primary mt-2 w-full">
                  Create Account
                </Link>
              </>
            )}
          </nav>
        )}
      </header>
      <main className="flex-1">
        {children ?? <Outlet />}
      </main>
      <footer className="border-t border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:flex-wrap sm:items-start sm:text-left">
            <div className="max-w-xs">
              <Logo />
              <p className="mt-3 text-sm leading-relaxed text-charcoal-soft">
                Learn together. Teach together. Grow together — the peer-to-peer skill exchange for university students.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-12">
              <div>
                <p className="label">Platform</p>
                <div className="mt-2 flex flex-col items-center gap-2 sm:items-start">
                  <Link to="/explore" className="text-sm text-charcoal-soft hover:text-forest">Explore Skills</Link>
                  <Link to="/explore-students" className="text-sm text-charcoal-soft hover:text-forest">Explore Students</Link>
                  <Link to="/blog" className="text-sm text-charcoal-soft hover:text-forest">Blog</Link>
                </div>
              </div>
              <div>
                <p className="label">Company</p>
                <div className="mt-2 flex flex-col items-center gap-2 sm:items-start">
                  <Link to="/about" className="text-sm text-charcoal-soft hover:text-forest">About Us</Link>
                  <Link to="/contact" className="text-sm text-charcoal-soft hover:text-forest">Contact Us</Link>
                  <Link to="/register" className="text-sm text-charcoal-soft hover:text-forest">Join Now</Link>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-8 border-t border-line pt-6 text-center text-xs text-charcoal-muted">
            © {new Date().getFullYear()} SkillBridge. Built by students, for students.
          </p>
        </div>
      </footer>
    </div>
  );
}

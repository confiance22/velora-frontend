import { useState, type MouseEvent } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Bike, UserRound, LayoutDashboard, Smartphone } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { APP_SECTION_PROGRESS } from '../../config/mobile';
import { scrollToProgress } from '../../experience/scrollState';
import { ThemeToggle } from '../ui/ThemeToggle';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/bikes', label: 'Fleet' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact Us' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout, toast } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToApp = (event: MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    if (location.pathname === '/') {
      event.preventDefault();
      scrollToProgress(APP_SECTION_PROGRESS);
    }
  };

  const handleLogout = () => {
    logout();
    toast('Signed out. See you on the road.', 'success');
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring rounded text-sm font-medium transition-colors ${isActive ? 'text-lime' : 'text-white/65 hover:text-lime'}`;

  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-white/[0.06] bg-gradient-to-b from-midnight/85 via-midnight/40 to-transparent backdrop-blur-xl">
      <nav className="container-shell flex h-[72px] items-center justify-between" aria-label="Main navigation">
        <Link to="/" className="focus-ring group flex items-center gap-2.5 rounded-lg" aria-label="VELORA home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-midnight shadow-glow transition-transform group-hover:rotate-12">
            <Bike size={20} strokeWidth={2.4} />
          </span>
          <span className="font-display text-xl font-bold tracking-[0.18em]">VELORA</span>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
          <Link
            to="/#get-the-app"
            onClick={scrollToApp}
            className="focus-ring flex items-center gap-1.5 rounded text-sm font-medium text-white/65 transition-colors hover:text-lime"
          >
            <Smartphone size={15} aria-hidden="true" /> Get the App
          </Link>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              <span className="flex items-center gap-1.5">
                <LayoutDashboard size={15} /> Admin
              </span>
            </NavLink>
          )}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {user ? (
            <>
              <NavLink to="/account" className="focus-ring flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white/70 hover:text-lime">
                <UserRound size={16} /> {user.fullName.split(' ')[0]}
              </NavLink>
              <button type="button" onClick={handleLogout} className="focus-ring rounded-full border border-white/15 px-4 py-2 text-sm text-white/70 hover:border-orange/50 hover:text-orange">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="focus-ring rounded-full px-4 py-2 text-sm text-white/70 hover:text-lime">Sign in</Link>
              <Link to="/register" className="btn-neon !px-5 !py-2 !text-xs">Get riding</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="focus-ring rounded-lg p-2 text-white md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10 bg-midnight/95 md:hidden"
          >
            <div className="container-shell flex flex-col gap-1 py-5">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-sm text-white/75 hover:bg-white/5 hover:text-lime">
                  {link.label}
                </NavLink>
              ))}
              <Link
                to="/#get-the-app"
                onClick={scrollToApp}
                className="flex items-center gap-2 rounded-xl px-3 py-3 text-sm text-lime hover:bg-white/5"
              >
                <Smartphone size={16} aria-hidden="true" /> Get the App
              </Link>
              {user?.role === 'ADMIN' && (
                <NavLink to="/admin" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-sm text-white/75 hover:bg-white/5">
                  Admin portal
                </NavLink>
              )}
              <div className="mt-3 border-t border-white/10 pt-4">
                <div className="mb-3 flex items-center justify-between px-3">
                  <span className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-white/40">Appearance</span>
                  <ThemeToggle />
                </div>
                {user ? (
                  <>
                    <NavLink to="/account" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-white/75">My account</NavLink>
                    <NavLink to="/account/bookings" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-3 text-sm text-white/75">My bookings</NavLink>
                    <button type="button" onClick={() => { handleLogout(); setOpen(false); }} className="block w-full rounded-xl px-3 py-3 text-left text-sm text-orange">Sign out</button>
                  </>
                ) : (
                  <div className="flex gap-3">
                    <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-full border border-white/15 px-4 py-3 text-center text-sm">Sign in</Link>
                    <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-lime px-4 py-3 text-center text-sm font-bold text-midnight">Get riding</Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

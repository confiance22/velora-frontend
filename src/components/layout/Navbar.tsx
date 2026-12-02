import { useState, type MouseEvent } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Bike, UserRound, LayoutDashboard, Smartphone } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { scrollToAppSection } from '../../experience/scrollState';
import { ThemeToggle } from '../ui/ThemeToggle';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/bikes', label: 'Fleet' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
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
      scrollToAppSection();
    }
  };

  const handleLogout = () => {
    logout();
    toast('Signed out. See you on the road.', 'success');
    navigate('/');
  };

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `focus-ring nav-link ${isActive ? 'is-active' : ''}`;

  return (
    <header className="nav-dock glass-strong" aria-label="Main navigation">
      <nav className="flex items-center justify-between gap-2" aria-label="Primary">
        <Link to="/" className="focus-ring flex items-center gap-2.5 rounded-full" aria-label="VELORA home">
          <span className="nav-mark"><Bike size={17} strokeWidth={2.4} /></span>
          <span className="font-display text-[0.95rem] font-bold tracking-[0.2em] ink">VELORA</span>
        </Link>

        <div className="hidden items-center gap-0.5 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
              {link.label}
            </NavLink>
          ))}
          <Link to="/#get-the-app" onClick={scrollToApp} className="nav-link">
            Get the App
          </Link>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              Admin
            </NavLink>
          )}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <span className="nav-icon-btn"><ThemeToggle /></span>
          {user ? (
            <>
              <NavLink to="/account" className="nav-link" title={user.fullName}>
                <span className="flex items-center gap-1.5"><UserRound size={15} /> {user.fullName.split(' ')[0]}</span>
              </NavLink>
              <button type="button" onClick={handleLogout} className="focus-ring nav-link">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Sign in</Link>
              <Link to="/register" className="btn-ink !px-5 !py-2.5 !text-[0.72rem]">Get riding</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="focus-ring nav-icon-btn md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="glass-strong mt-2 overflow-hidden !rounded-3xl md:hidden"
          >
            <div className="flex flex-col gap-1 p-3">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} onClick={() => setOpen(false)} className="nav-link text-left">
                  {link.label}
                </NavLink>
              ))}
              <Link to="/#get-the-app" onClick={scrollToApp} className="nav-link flex items-center gap-2 text-left">
                <Smartphone size={15} aria-hidden="true" /> Get the App
              </Link>
              {user?.role === 'ADMIN' && (
                <NavLink to="/admin" onClick={() => setOpen(false)} className="nav-link flex items-center gap-2 text-left">
                  <LayoutDashboard size={15} aria-hidden="true" /> Admin portal
                </NavLink>
              )}
              <div className="mt-2 border-t border-sky/20 pt-3">
                <div className="mb-2 flex items-center justify-between px-3">
                  <span className="eyebrow">Appearance</span>
                  <ThemeToggle />
                </div>
                {user ? (
                  <>
                    <NavLink to="/account" onClick={() => setOpen(false)} className="nav-link block text-left">My account</NavLink>
                    <NavLink to="/account/bookings" onClick={() => setOpen(false)} className="nav-link block text-left">My bookings</NavLink>
                    <button type="button" onClick={() => { handleLogout(); setOpen(false); }} className="nav-link block w-full text-left">Sign out</button>
                  </>
                ) : (
                  <div className="flex gap-2 px-2">
                    <Link to="/login" onClick={() => setOpen(false)} className="btn-line flex-1 !py-2.5">Sign in</Link>
                    <Link to="/register" onClick={() => setOpen(false)} className="btn-ink flex-1 !py-2.5">Get riding</Link>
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

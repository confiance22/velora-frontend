import { Link } from 'react-router-dom';
import { Bike, Instagram, Twitter, Github } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function Footer() {
  const user = useAppStore((state) => state.user);

  return (
    <footer className="relative z-20 mt-24 border-t border-sky/20">
      <div className="container-shell grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="nav-mark"><Bike size={18} /></span>
            <span className="font-display text-xl font-bold tracking-[0.2em] ink">VELORA</span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ink-muted">
            Light-Line bicycles, designed as one continuous idea across web, film and app.
          </p>
          <div className="flex gap-3">
            {[Instagram, Twitter, Github].map((Icon, index) => (
              <a
                key={index}
                href="mailto:hello@velora.city"
                aria-label="Email VELORA"
                className="focus-ring nav-icon-btn !h-9 !w-9 border border-sky/25"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="eyebrow mb-5">Explore</h3>
          <ul className="space-y-3 text-sm text-ink-muted">
            <li><Link className="hover:text-sky-deep" to="/">Home</Link></li>
            <li><Link className="hover:text-sky-deep" to="/bikes">The fleet</Link></li>
            <li><Link className="hover:text-sky-deep" to="/about">About VELORA</Link></li>
            <li><Link className="hover:text-sky-deep" to="/contact">Contact us</Link></li>
            <li><Link className="hover:text-sky-deep" to="/#get-the-app">Get the App</Link></li>
            <li><Link className="hover:text-sky-deep" to="/account/bookings">My rides</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="eyebrow mb-5">Account</h3>
          <ul className="space-y-3 text-sm text-ink-muted">
            {user ? (
              <>
                <li><Link className="hover:text-sky-deep" to="/account">My account</Link></li>
                <li><Link className="hover:text-sky-deep" to="/account/bookings">My tickets</Link></li>
                <li><Link className="hover:text-sky-deep" to="/account/profile">Profile</Link></li>
                {user.role === 'ADMIN' && <li><Link className="hover:text-sky-deep" to="/admin">Admin portal</Link></li>}
              </>
            ) : (
              <>
                <li><Link className="hover:text-sky-deep" to="/login">Sign in</Link></li>
                <li><Link className="hover:text-sky-deep" to="/register">Create account</Link></li>
              </>
            )}
          </ul>
        </div>

        <div>
          <h3 className="eyebrow mb-5">Ride with us</h3>
          <p className="text-sm leading-relaxed text-ink-muted">Pay at pickup. Cancel free before your rental starts.</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-sky/30 bg-sky/10 px-4 py-2 text-xs text-sky-deep">
            <span className="h-2 w-2 rounded-full bg-sky-deep" /> Fleet online
          </div>
        </div>
      </div>
      <div className="container-shell flex flex-col gap-3 border-t border-sky/20 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} VELORA. Built for the next ride.</span>
        <span>Light-Line design · Blender film · configured in 3D</span>
      </div>
    </footer>
  );
}

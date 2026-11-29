import { Link } from 'react-router-dom';
import { Bike, Instagram, Twitter, Github } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function Footer() {
  const user = useAppStore((state) => state.user);

  return (
    <footer className="relative z-20 mt-24 border-t border-white/10 bg-midnight/75 backdrop-blur-2xl">
      <div className="container-shell grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-midnight"><Bike size={20} /></span>
            <span className="font-display text-xl font-bold tracking-[0.18em]">VELORA</span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-white/50">
            Premium bicycles, reimagined. Browse in 3D, choose your color, and ride the future of the city.
          </p>
          <div className="flex gap-3">
            {[Instagram, Twitter, Github].map((Icon, index) => (
              <a key={index} href="mailto:hello@velora.city" aria-label="Email VELORA" className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/50 hover:border-lime/50 hover:text-lime">
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xs font-bold uppercase tracking-[0.25em] text-white/80">Explore</h3>
          <ul className="space-y-3 text-sm text-white/50">
            <li><Link className="hover:text-lime" to="/">Home</Link></li>
            <li><Link className="hover:text-lime" to="/bikes">The fleet</Link></li>
            <li><Link className="hover:text-lime" to="/about">About VELORA</Link></li>
            <li><Link className="hover:text-lime" to="/contact">Contact us</Link></li>
            <li><Link className="hover:text-lime" to="/#get-the-app">Get the App</Link></li>
            <li><Link className="hover:text-lime" to="/#pricing">Pricing</Link></li>
            <li><Link className="hover:text-lime" to="/account/bookings">My rides</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xs font-bold uppercase tracking-[0.25em] text-white/80">Account</h3>
          <ul className="space-y-3 text-sm text-white/50">
            {user ? (
              <>
                <li><Link className="hover:text-lime" to="/account">My account</Link></li>
                <li><Link className="hover:text-lime" to="/account/bookings">My tickets</Link></li>
                <li><Link className="hover:text-lime" to="/account/profile">Profile</Link></li>
                {user.role === 'ADMIN' && <li><Link className="hover:text-lime" to="/admin">Admin portal</Link></li>}
              </>
            ) : (
              <>
                <li><Link className="hover:text-lime" to="/login">Sign in</Link></li>
                <li><Link className="hover:text-lime" to="/register">Create account</Link></li>
              </>
            )}
          </ul>
        </div>
        <div>
          <h3 className="mb-5 font-display text-xs font-bold uppercase tracking-[0.25em] text-white/80">Ride with us</h3>
          <p className="text-sm leading-relaxed text-white/50">Pay at pickup. Cancel free before your rental starts.</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/5 px-4 py-2 text-xs text-lime">
            <span className="h-2 w-2 animate-pulse rounded-full bg-lime" /> Fleet online
          </div>
        </div>
      </div>
      <div className="container-shell flex flex-col gap-3 border-t border-white/[0.06] py-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} VELORA. Built for the next ride.</span>
        <span>Light-Line design · 3D configured in Blender · rendered in real time</span>
      </div>
    </footer>
  );
}

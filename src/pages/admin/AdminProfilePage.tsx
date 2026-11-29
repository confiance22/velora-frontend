import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Mail, Moon, ShieldCheck, Sun, UserRound } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { PortalPageHeader, PortalPanel, PortalStatCard } from '../../components/portal/PortalPrimitives';
import { mergeBookings, readLocalBookings } from '../../lib/localBookings';
import { useAllBookings } from '../../hooks/useApi';
import { useAppStore } from '../../store/useAppStore';

export function AdminProfilePage() {
  const { user, theme, logout, toast } = useAppStore();
  const navigate = useNavigate();
  const { data: remote = [] } = useAllBookings();
  const bookings = useMemo(() => mergeBookings(remote, readLocalBookings()), [remote]);

  const handleLogout = () => {
    logout();
    toast('Signed out. See you on the road.', 'success');
    navigate('/');
  };

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Account"
        title="Your profile."
        description="The identity and preferences attached to this admin session."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <PortalStatCard icon={ShieldCheck} label="Role" value={user?.role ?? 'ADMIN'} hint="Full fleet and booking access" accent />
        <PortalStatCard icon={CalendarDays} label="Bookings managed" value={bookings.length} hint="Server and offline records" />
        <PortalStatCard icon={UserRound} label="Account ID" value={user?.id ?? '—'} hint="Issued by the local API" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <PortalPanel title="Details" description="Loaded from your signed-in session.">
          <dl className="space-y-4">
            {[
              { icon: UserRound, label: 'Full name', value: user?.fullName ?? 'Administrator' },
              { icon: Mail, label: 'Email', value: user?.email ?? 'admin@velora.com' },
              { icon: ShieldCheck, label: 'Access level', value: user?.role ?? 'ADMIN' },
              { icon: CalendarDays, label: 'Member since', value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Current session' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-3 rounded-xl border border-white/10 bg-midnight/30 p-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-lime/10 text-lime"><Icon size={16} aria-hidden="true" /></span>
                <div>
                  <dt className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-pearl">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </PortalPanel>

        <div className="space-y-5">
          <PortalPanel title="Appearance" description="The portal follows the theme you choose anywhere on the site.">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-midnight/30 p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime">
                  {theme === 'dark' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-pearl">{theme === 'dark' ? 'Dark' : 'Light'} mode</p>
                  <p className="mt-0.5 text-xs text-white/45">Light is the default across VELORA.</p>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </PortalPanel>

          <PortalPanel title="Need a hand?" description="Reach the team without leaving your workspace.">
            <div className="flex flex-wrap gap-3">
              <Link to="/contact" className="btn-neon inline-flex">Contact support</Link>
              <Link to="/" className="focus-ring inline-flex items-center rounded-full border border-white/15 px-5 py-3 text-sm text-white/65 hover:border-lime/50 hover:text-lime">Back to site</Link>
            </div>
          </PortalPanel>

          <PortalPanel title="Session" description="End access to this admin portal on this device.">
            <Button variant="danger" onClick={handleLogout}><LogOut size={16} /> Sign out</Button>
          </PortalPanel>
        </div>
      </div>
    </div>
  );
}

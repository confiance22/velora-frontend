import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  Inbox,
  LogOut,
  Mail,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import {
  PortalPageHeader,
  PortalPanel,
  PortalStatCard,
  PortalStatusPill,
} from '../../components/portal/PortalPrimitives';
import { useMyBookings } from '../../hooks/useApi';
import { mergeBookings, readLocalBookings } from '../../lib/localBookings';
import { useAppStore } from '../../store/useAppStore';

const PROFILE_KEY = 'velora_profile';

interface ProfilePrefs {
  fullName?: string;
  phone?: string;
}

function readPrefs(): ProfilePrefs {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object') return {};
    const value = parsed as ProfilePrefs;
    return {
      fullName: typeof value.fullName === 'string' ? value.fullName : undefined,
      phone: typeof value.phone === 'string' ? value.phone : undefined,
    };
  } catch {
    return {};
  }
}

export function AccountProfilePage() {
  const { user, theme, logout, toast } = useAppStore();
  const navigate = useNavigate();
  const { data: remote = [] } = useMyBookings();
  const local = useMemo(() => readLocalBookings(), []);
  const bookings = useMemo(() => mergeBookings(remote, local), [remote, local]);
  const [form, setForm] = useState<ProfilePrefs>(() => ({
    fullName: readPrefs().fullName ?? user?.fullName ?? '',
    phone: readPrefs().phone ?? user?.phone ?? '',
  }));

  useEffect(() => {
    setForm({
      fullName: readPrefs().fullName ?? user?.fullName ?? '',
      phone: readPrefs().phone ?? user?.phone ?? '',
    });
  }, [user?.id, user?.fullName, user?.phone]);

  const completed = bookings.filter((booking) => booking.status === 'COMPLETED').length;
  const changed =
    (form.fullName ?? '') !== (user?.fullName ?? '') || (form.phone ?? '') !== (user?.phone ?? '');

  const save = () => {
    if (!form.fullName?.trim()) {
      toast('Your name cannot be empty.', 'error');
      return;
    }
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ fullName: form.fullName.trim(), phone: form.phone?.trim() ?? '' }));
    toast('Profile preferences saved on this device.', 'success');
  };

  const reset = () => {
    localStorage.removeItem(PROFILE_KEY);
    setForm({ fullName: user?.fullName ?? '', phone: user?.phone ?? '' });
    toast('Profile details restored.', 'success');
  };

  const handleLogout = () => {
    logout();
    toast('Signed out. See you on the road.', 'success');
    navigate('/');
  };

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Account"
        title="Your rider profile."
        description="Manage the details shown on your tickets and personalize your VELORA experience."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <PortalStatCard icon={UserRound} label="Rider" value={form.fullName?.split(' ')[0] || user?.fullName?.split(' ')[0] || 'Rider'} hint="Your account display name" accent />
        <PortalStatCard icon={CalendarDays} label="Tickets" value={bookings.length} hint="Server and offline bookings" />
        <PortalStatCard icon={Check} label="Completed rides" value={completed} hint="Rides finished so far" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <PortalPanel title="Personal details" description="These details are shown on your rental tickets.">
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <Input
              id="profile-name"
              label="Full name"
              value={form.fullName ?? ''}
              onChange={(event) => setForm((state) => ({ ...state, fullName: event.target.value }))}
              autoComplete="name"
              placeholder="Alex Rivera"
            />
            <Input
              id="profile-email"
              label="Email"
              value={user?.email ?? ''}
              disabled
              readOnly
              hint="Your email is tied to your sign-in and cannot be changed here."
            />
            <Input
              id="profile-phone"
              label="Phone"
              value={form.phone ?? ''}
              onChange={(event) => setForm((state) => ({ ...state, phone: event.target.value }))}
              autoComplete="tel"
              placeholder="+1 555 0100"
            />
            <div className="flex flex-wrap gap-3 border-t border-white/10 pt-5">
              <Button type="submit" disabled={!changed}>
                <Check size={16} /> Save changes
              </Button>
              <Button type="button" variant="secondary" onClick={reset} disabled={!changed}>
                <RotateCcw size={15} /> Reset
              </Button>
            </div>
          </form>
        </PortalPanel>

        <div className="space-y-5">
          <PortalPanel title="Membership" description="Your account at a glance.">
            <dl className="space-y-3">
              {[
                { icon: UserRound, label: 'Account ID', value: user?.id ?? '—' },
                { icon: ShieldCheck, label: 'Role', value: user?.role ?? 'USER' },
                {
                  icon: CalendarDays,
                  label: 'Member since',
                  value: user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Current session',
                },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-midnight/30 p-4">
                  <span className="flex items-center gap-2.5 text-sm text-white/55">
                    <Icon size={15} className="text-lime" aria-hidden="true" /> {label}
                  </span>
                  <span className="font-display text-sm font-bold text-pearl">{value}</span>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-midnight/30 p-4">
              <span className="text-sm text-white/55">Account status</span>
              <PortalStatusPill status="ACTIVE" label="Verified" />
            </div>
          </PortalPanel>

          <PortalPanel title="Appearance" description="Choose how VELORA looks on this device.">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-midnight/30 p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime">
                  {theme === 'dark' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-pearl">{theme === 'dark' ? 'Dark' : 'Light'} mode</p>
                  <p className="mt-0.5 text-xs text-white/45">Light is the default. Your choice is remembered.</p>
                </div>
              </div>
              <ThemeToggle />
            </div>
          </PortalPanel>

          <PortalPanel title="Support" description="We are one message away.">
            <div className="flex flex-wrap gap-3">
              <Link to="/contact" className="btn-neon inline-flex items-center gap-2">
                <Inbox size={15} aria-hidden="true" /> Contact support
              </Link>
              <Link
                to="/account/bookings"
                className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-3 text-sm text-white/65 transition-colors hover:border-lime/50 hover:text-lime"
              >
                <Mail size={15} aria-hidden="true" /> My tickets
              </Link>
            </div>
          </PortalPanel>

          <PortalPanel title="Session" description="End your access on this device.">
            <Button variant="danger" onClick={handleLogout}>
              <LogOut size={16} /> Sign out
            </Button>
          </PortalPanel>
        </div>
      </div>
    </div>
  );
}

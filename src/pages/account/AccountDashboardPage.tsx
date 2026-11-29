import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bike as BikeIcon,
  CalendarCheck2,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Inbox,
  MapPin,
  Ticket,
  UserRound,
} from 'lucide-react';
import {
  PortalEmptyState,
  PortalPageHeader,
  PortalPanel,
  PortalStatCard,
  PortalStatusPill,
} from '../../components/portal/PortalPrimitives';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { useMyBookings } from '../../hooks/useApi';
import { mergeBookings, readLocalBookings } from '../../lib/localBookings';
import { useAppStore } from '../../store/useAppStore';
import type { Booking } from '../../types';

const shortcuts = [
  { to: '/bikes', label: 'Find a bike', description: 'Browse the full fleet and configure your ride.', icon: BikeIcon },
  { to: '/account/bookings', label: 'My tickets', description: 'Pickup times, references and cancellations.', icon: Ticket },
  { to: '/account/profile', label: 'Profile', description: 'Update your details and choose a theme.', icon: UserRound },
  { to: '/contact', label: 'Need help?', description: 'Send a message to the VELORA team.', icon: Inbox },
];

function reference(id: number) {
  return `VL-${String(id).slice(-6)}`;
}

export function AccountDashboardPage() {
  const user = useAppStore((state) => state.user);
  const { data: remote = [], isLoading } = useMyBookings();
  const local = useMemo(() => readLocalBookings(), []);
  const bookings = useMemo(() => mergeBookings(remote, local), [remote, local]);

  const ordered = useMemo(
    () => [...bookings].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [bookings],
  );
  const upcoming = useMemo(
    () =>
      ordered
        .filter((booking) => booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED' && new Date(booking.startTime).getTime() >= Date.now())
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    [ordered],
  );
  const nextRide = upcoming[0];
  const active = bookings.filter((booking) => booking.status === 'ACTIVE' || booking.status === 'CONFIRMED').length;
  const completed = bookings.filter((booking) => booking.status === 'COMPLETED').length;
  const spent = bookings
    .filter((booking) => booking.status !== 'CANCELLED')
    .reduce((sum, booking) => sum + Number(booking.totalPrice ?? 0), 0);

  const columns: PortalColumn<Booking>[] = [
    {
      key: 'reference',
      header: 'Ticket',
      sortValue: (booking) => booking.id,
      render: (booking) => <span className="font-mono text-xs text-white/55">{reference(booking.id)}</span>,
    },
    {
      key: 'bike',
      header: 'Bike',
      sortValue: (booking) => booking.bike?.name ?? '',
      render: (booking) => <span className="font-semibold text-pearl">{booking.bike?.name ?? 'VELORA bike'}</span>,
    },
    {
      key: 'pickup',
      header: 'Pickup',
      sortValue: (booking) => new Date(booking.startTime).getTime(),
      render: (booking) => <span className="text-white/60">{new Date(booking.startTime).toLocaleString()}</span>,
    },
    { key: 'status', header: 'Status', sortValue: (booking) => booking.status, render: (booking) => <PortalStatusPill status={booking.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: () => (
        <Link to="/account/bookings" className="focus-ring inline-flex items-center gap-1 rounded text-xs font-bold text-lime hover:underline">
          View ticket <ArrowRight size={13} aria-hidden="true" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Rider portal"
        title={`Ready for your next ride, ${user?.fullName?.split(' ')[0] ?? 'rider'}?`}
        description="Everything you need for a smooth pickup, from upcoming tickets to your saved details."
        actions={
          <Link to="/bikes" className="btn-neon inline-flex items-center gap-2">
            Book a bike <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard icon={CalendarCheck2} label="Upcoming rides" value={upcoming.length} hint="Ready for pickup" accent />
        <PortalStatCard icon={Clock3} label="Active rentals" value={active} hint="Confirmed or on the road" />
        <PortalStatCard icon={Ticket} label="Completed rides" value={completed} hint="Trips you have finished" />
        <PortalStatCard icon={CircleDollarSign} label="Total spend" value={`$${spent.toFixed(0)}`} hint="Pay at pickup, no card needed" />
      </div>

      {nextRide ? (
        <section className="relative overflow-hidden rounded-3xl border border-lime/35 bg-lime p-6 text-midnight shadow-glow sm:p-8">
          <span className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-midnight/10" />
          <span className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-midnight/[0.07]" />
          <div className="relative grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-midnight/65">Your next pickup</p>
                <span className="rounded-full bg-midnight/15 px-3 py-1 font-mono text-[10px] font-bold">{reference(nextRide.id)}</span>
              </div>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{nextRide.bike?.name ?? 'VELORA bike'}</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <CalendarDays size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Pickup</p>
                    <p className="mt-1 text-sm font-semibold">{new Date(nextRide.startTime).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock3 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Return</p>
                    <p className="mt-1 text-sm font-semibold">{new Date(nextRide.endTime).toLocaleString()}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Where</p>
                    <p className="mt-1 text-sm font-semibold">VELORA studio · Downtown</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-midnight/10 px-4 py-2 text-xs font-bold">{nextRide.status}</span>
              <Link to="/account/bookings" className="focus-ring inline-flex items-center gap-2 rounded-full bg-midnight px-6 py-3 font-display text-xs font-bold uppercase tracking-wider text-pearl transition-transform hover:scale-[1.02]">
                Open ticket <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-panel shadow-glass">
          <PortalEmptyState
            icon={BikeIcon}
            title={isLoading ? 'Loading your rides…' : 'No rides booked yet'}
            message={isLoading ? 'Checking your tickets.' : 'Your next VELORA ride is one click away. Pick a bike and choose a pickup time.'}
            action={
              <Link to="/bikes" className="btn-neon inline-flex">
                Explore the fleet
              </Link>
            }
          />
        </div>
      )}

      <div>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-pearl">Recent activity</h2>
            <p className="mt-1 text-xs text-white/50">Your latest reservations at a glance.</p>
          </div>
          <Link to="/account/bookings" className="focus-ring inline-flex items-center gap-1 rounded text-xs font-bold text-lime hover:underline">
            All tickets <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {ordered.length > 0 ? (
          <PortalTable
            columns={columns}
            rows={ordered.slice(0, 5)}
            rowKey={(booking) => `dashboard-${booking.id}`}
            loading={isLoading}
            minWidth={720}
            emptyTitle="No activity yet"
            emptyMessage="Bookings you make will appear here."
          />
        ) : (
          <div className="rounded-2xl border border-white/10 bg-panel shadow-glass">
            <PortalEmptyState icon={Ticket} title="Nothing to show" message="Your recent bookings will appear here once you reserve a bike." />
          </div>
        )}
      </div>

      <PortalPanel title="Shortcuts" description="The places riders use most.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map(({ to, label, description, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="focus-ring group rounded-xl border border-white/10 bg-midnight/30 p-4 transition-all hover:-translate-y-0.5 hover:border-lime/40"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-lime/10 text-lime transition-colors group-hover:bg-lime group-hover:text-midnight">
                <Icon size={18} aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-sm font-bold text-pearl">{label}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">{description}</p>
            </Link>
          ))}
        </div>
      </PortalPanel>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-panel p-5 shadow-glass">
        <div>
          <p className="font-display text-sm font-bold text-pearl">Prefer the old view?</p>
          <p className="mt-1 text-xs text-white/50">Your tickets are also available from the main site.</p>
        </div>
        <Link
          to="/"
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-pearl transition-colors hover:border-lime/60 hover:text-lime"
        >
          Back to site <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

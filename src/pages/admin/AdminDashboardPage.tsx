import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bike as BikeIcon,
  CalendarCheck2,
  CircleDollarSign,
  Inbox,
  Plus,
  Ticket,
  Wrench,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  PortalAvatar,
  PortalPageHeader,
  PortalPanel,
  PortalStatCard,
  PortalStatusPill,
} from '../../components/portal/PortalPrimitives';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { useAdminStats, useAllBookings, useBikes } from '../../hooks/useApi';
import { CATALOG } from '../../data/catalog';
import { mergeBookings, readLocalBookings } from '../../lib/localBookings';
import type { Booking } from '../../types';

const quickLinks = [
  { to: '/admin/bookings', label: 'Manage bookings', description: 'Confirm, activate and close rides.', icon: Ticket },
  { to: '/admin/fleet', label: 'Edit the fleet', description: 'Update bikes, pricing and availability.', icon: BikeIcon },
  { to: '/admin/enquiries', label: 'Read enquiries', description: 'Follow up with riders who reached out.', icon: Inbox },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { data: stats } = useAdminStats();
  const { data: bookings = [], isLoading: bookingsLoading } = useAllBookings();
  const { data: bikes = CATALOG } = useBikes();

  const local = useMemo(() => readLocalBookings(), []);
  const merged = useMemo(() => mergeBookings(bookings, local), [bookings, local]);
  const recent = useMemo(
    () => [...merged].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()).slice(0, 5),
    [merged],
  );

  const displayStats = stats ?? {
    totalBikes: bikes.length || CATALOG.length,
    activeRentals: merged.filter((booking) => booking.status === 'CONFIRMED' || booking.status === 'ACTIVE').length,
    totalBookings: merged.length,
    revenue: merged.reduce((sum, booking) => sum + Number(booking.totalPrice ?? 0), 0),
  };

  const available = bikes.filter((bike) => bike.status === 'AVAILABLE').length;
  const maintenance = bikes.length - available;

  const columns: PortalColumn<Booking>[] = [
    {
      key: 'reference',
      header: 'Reference',
      sortValue: (booking) => booking.id,
      render: (booking) => <span className="font-mono text-xs text-white/55">#VL-{String(booking.id).slice(-6)}</span>,
    },
    {
      key: 'rider',
      header: 'Rider',
      sortValue: (booking) => booking.user?.fullName ?? '',
      render: (booking) => {
        const name = booking.user?.fullName ?? booking.user?.email ?? 'Guest rider';
        return (
          <div className="flex items-center gap-3">
            <PortalAvatar name={name} className="h-8 w-8 text-[10px]" />
            <span className="font-semibold text-pearl">{name}</span>
          </div>
        );
      },
    },
    { key: 'bike', header: 'Bike', sortValue: (booking) => booking.bike?.name ?? '', render: (booking) => booking.bike?.name ?? '—' },
    {
      key: 'pickup',
      header: 'Pickup',
      sortValue: (booking) => new Date(booking.startTime).getTime(),
      render: (booking) => <span className="text-white/60">{new Date(booking.startTime).toLocaleString()}</span>,
    },
    { key: 'status', header: 'Status', sortValue: (booking) => booking.status, render: (booking) => <PortalStatusPill status={booking.status} /> },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Control center"
        title="Good to see you."
        description="A live view of the fleet, today's bookings and the work that needs attention."
        actions={
          <Button onClick={() => navigate('/admin/fleet?new=1')}>
            <Plus size={16} aria-hidden="true" /> Add bike
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard icon={BikeIcon} label="Total bikes" value={displayStats.totalBikes} hint={`${available} available to ride`} />
        <PortalStatCard icon={CalendarCheck2} label="Active rentals" value={displayStats.activeRentals} hint="Confirmed and on the road" accent />
        <PortalStatCard icon={Ticket} label="Total bookings" value={displayStats.totalBookings} hint="Server and offline reservations" />
        <PortalStatCard icon={CircleDollarSign} label="Revenue" value={`$${Number(displayStats.revenue).toFixed(0)}`} hint="Collected at pickup" />
      </div>

      <PortalPanel
        title="Recent bookings"
        description="The latest activity across every channel."
        actions={<Link to="/admin/bookings" className="focus-ring inline-flex items-center gap-1 rounded text-xs font-bold text-lime hover:underline">View all <ArrowUpRight size={14} /></Link>}
        className="overflow-hidden"
      >
        <PortalTable
          columns={columns}
          rows={recent}
          rowKey={(booking) => `recent-${booking.id}`}
          loading={bookingsLoading}
          minWidth={720}
          emptyTitle="No bookings yet"
          emptyMessage="New reservations will appear here as soon as riders book."
        />
      </PortalPanel>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <PortalPanel title="Fast track" description="Jump straight into the work you do most.">
          <div className="grid gap-3 sm:grid-cols-3">
            {quickLinks.map(({ to, label, description, icon: Icon }) => (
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

        <PortalPanel title="Fleet health" description="A quick read on what is ready to ride.">
          <div className="space-y-5">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-white/60"><BikeIcon size={16} className="text-lime" /> Available</span>
              <span className="font-display text-lg font-bold text-pearl">{available}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-lime" style={{ width: `${bikes.length ? (available / bikes.length) * 100 : 0}%` }} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-white/60"><Wrench size={16} className="text-orange" /> In maintenance</span>
              <span className="font-display text-lg font-bold text-pearl">{maintenance}</span>
            </div>
            <p className="rounded-xl border border-lime/25 bg-lime/5 p-4 text-xs leading-relaxed text-white/55">
              Keep maintenance bikes off the booking flow until they are inspected. Every change you make in Fleet updates the public catalog immediately.
            </p>
          </div>
        </PortalPanel>
      </div>
    </div>
  );
}

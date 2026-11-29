import { useMemo } from 'react';
import { BarChart3, Bike, CalendarCheck2, TrendingUp } from 'lucide-react';
import { PortalPageHeader, PortalPanel, PortalStatCard, PortalStatusPill } from '../../components/portal/PortalPrimitives';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { useAdminStats, useAllBookings, useBikes } from '../../hooks/useApi';
import { CATALOG } from '../../data/catalog';
import { mergeBookings, readLocalBookings } from '../../lib/localBookings';
import type { BookingStatus } from '../../types';

interface BikeSummary {
  id: number;
  name: string;
  bookings: number;
  revenue: number;
}

const statusOrder: BookingStatus[] = ['CONFIRMED', 'ACTIVE', 'COMPLETED', 'PENDING', 'CANCELLED'];

export function AdminReportsPage() {
  const { data: stats } = useAdminStats();
  const { data: remote = [] } = useAllBookings();
  const { data: bikes = CATALOG } = useBikes();
  const local = useMemo(() => readLocalBookings(), []);
  const bookings = useMemo(() => mergeBookings(remote, local), [remote, local]);

  const statusCounts = useMemo(
    () => statusOrder.map((status) => ({ status, count: bookings.filter((booking) => booking.status === status).length })),
    [bookings],
  );
  const maxStatus = Math.max(1, ...statusCounts.map((item) => item.count));
  const revenue = bookings.reduce((sum, booking) => sum + Number(booking.totalPrice ?? 0), 0);

  const topBikes = useMemo<BikeSummary[]>(() => {
    const summary = new Map<number, BikeSummary>();
    bookings.forEach((booking) => {
      const id = booking.bike?.id ?? 0;
      const current = summary.get(id) ?? { id, name: booking.bike?.name ?? 'Unknown bike', bookings: 0, revenue: 0 };
      current.bookings += 1;
      current.revenue += Number(booking.totalPrice ?? 0);
      summary.set(id, current);
    });
    return [...summary.values()].sort((a, b) => b.bookings - a.bookings).slice(0, 6);
  }, [bookings]);

  const columns: PortalColumn<BikeSummary>[] = [
    { key: 'name', header: 'Bike', sortValue: (row) => row.name, render: (row) => <span className="font-semibold text-pearl">{row.name}</span> },
    { key: 'bookings', header: 'Bookings', sortValue: (row) => row.bookings, render: (row) => row.bookings },
    { key: 'revenue', header: 'Revenue', sortValue: (row) => row.revenue, render: (row) => <span className="font-semibold text-lime">${row.revenue.toFixed(2)}</span> },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Reports"
        title="Numbers behind the rides."
        description="A clear view of booking health and which bikes riders choose most."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStatCard icon={CalendarCheck2} label="Total bookings" value={stats?.totalBookings ?? bookings.length} hint="All recorded reservations" />
        <PortalStatCard icon={TrendingUp} label="Revenue" value={`$${(stats?.revenue ?? revenue).toFixed(0)}`} hint="Payments due at pickup" accent />
        <PortalStatCard icon={Bike} label="Fleet size" value={stats?.totalBikes ?? bikes.length} hint="Live catalog count" />
        <PortalStatCard icon={BarChart3} label="Completion rate" value={`${bookings.length ? Math.round((bookings.filter((booking) => booking.status === 'COMPLETED').length / bookings.length) * 100) : 0}%`} hint="Rides finished" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <PortalPanel title="Booking status" description="Where every reservation stands right now.">
          <div className="space-y-5">
            {statusCounts.map(({ status, count }) => (
              <div key={status}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <PortalStatusPill status={status} />
                  <span className="font-display text-sm font-bold tabular-nums text-pearl">{count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${(count / maxStatus) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </PortalPanel>

        <PortalPanel title="Fleet availability" description="Machines ready for the next booking.">
          <div className="space-y-6">
            {[
              { label: 'Available', value: bikes.filter((bike) => bike.status === 'AVAILABLE').length, color: 'bg-lime' },
              { label: 'Maintenance', value: bikes.filter((bike) => bike.status === 'MAINTENANCE').length, color: 'bg-orange' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-white/60">{item.label}</span>
                  <span className="font-display text-lg font-bold text-pearl">{item.value}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full ${item.color}`} style={{ width: `${bikes.length ? (item.value / bikes.length) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
            <div className="rounded-xl border border-white/10 bg-midnight/30 p-4 text-xs leading-relaxed text-white/50">
              Revenue is calculated from the rental total shown to the rider at checkout. Offline demo bookings are included so the numbers stay useful without the API.
            </div>
          </div>
        </PortalPanel>
      </div>

      <PortalPanel title="Most booked bikes" description="The machines riders keep coming back for.">
        <PortalTable columns={columns} rows={topBikes} rowKey={(row) => `report-${row.id}`} minWidth={540} emptyTitle="No bookings to report" emptyMessage="Once riders book, their most popular bikes will appear here." />
      </PortalPanel>
    </div>
  );
}

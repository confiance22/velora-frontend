import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Check, Copy, Eye, Search, X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/portal/ConfirmDialog';
import { PortalAvatar, PortalField, PortalFilterBar, PortalPageHeader, PortalStatusPill, portalInputClass } from '../../components/portal/PortalPrimitives';
import { PortalModal } from '../../components/portal/PortalModal';
import { PortalTable, type PortalColumn } from '../../components/portal/PortalTable';
import { RowActions } from '../../components/portal/RowActions';
import { useAllBookings, useUpdateBookingStatus } from '../../hooks/useApi';
import { errorMessage } from '../../lib/api';
import { isLocalBooking, mergeBookings, readLocalBookings, updateLocalBookingStatus } from '../../lib/localBookings';
import { useAppStore } from '../../store/useAppStore';
import type { Booking, BookingStatus } from '../../types';

const statuses: Array<'ALL' | BookingStatus> = ['ALL', 'PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

interface PendingAction {
  booking: Booking;
  status: BookingStatus;
  label: string;
}

export function AdminBookingsPage() {
  const { data: remote = [] } = useAllBookings();
  const updateStatus = useUpdateBookingStatus();
  const toast = useAppStore((state) => state.toast);
  const local = useMemo(() => readLocalBookings(), []);
  const bookings = useMemo(() => mergeBookings(remote, local), [remote, local]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | BookingStatus>('ALL');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return bookings
      .filter((booking) => status === 'ALL' || booking.status === status)
      .filter((booking) => {
        if (!term) return true;
        const rider = booking.user?.fullName ?? booking.user?.email ?? 'guest';
        return [rider, booking.bike?.name ?? '', String(booking.id)].some((value) => value.toLowerCase().includes(term));
      })
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [bookings, query, status]);

  const applyStatus = async (booking: Booking, nextStatus: BookingStatus) => {
    if (isLocalBooking(booking)) {
      updateLocalBookingStatus(booking.id, nextStatus);
      toast(`Booking marked ${nextStatus.toLowerCase()} (offline demo mode).`, 'success');
      setSelected(null);
      setPending(null);
      return;
    }
    try {
      await updateStatus.mutateAsync({ id: booking.id, status: nextStatus });
      toast(`Booking marked ${nextStatus.toLowerCase()}.`, 'success');
      setSelected(null);
      setPending(null);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const copyReference = async (booking: Booking) => {
    try {
      await navigator.clipboard.writeText(`VL-${booking.id}`);
      toast('Booking reference copied.', 'success');
    } catch {
      toast('Could not copy the reference.', 'error');
    }
  };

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
            <div className="min-w-0">
              <p className="truncate font-semibold text-pearl">{name}</p>
              <p className="truncate text-xs text-white/40">{booking.user?.email ?? 'Offline booking'}</p>
            </div>
          </div>
        );
      },
    },
    { key: 'bike', header: 'Bike', sortValue: (booking) => booking.bike?.name ?? '', render: (booking) => booking.bike?.name ?? '—' },
    {
      key: 'pickup',
      header: 'Pickup',
      sortValue: (booking) => new Date(booking.startTime).getTime(),
      render: (booking) => (
        <span className="flex items-center gap-1.5 text-white/60">
          <CalendarDays size={14} aria-hidden="true" /> {new Date(booking.startTime).toLocaleString()}
        </span>
      ),
    },
    { key: 'amount', header: 'Amount', sortValue: (booking) => Number(booking.totalPrice ?? 0), render: (booking) => <span className="font-semibold text-pearl">${Number(booking.totalPrice ?? 0).toFixed(2)}</span> },
    { key: 'status', header: 'Status', sortValue: (booking) => booking.status, render: (booking) => <PortalStatusPill status={booking.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (booking) => (
        <RowActions
          label={`Actions for booking ${booking.id}`}
          actions={[
            { label: 'View details', icon: Eye, onClick: () => setSelected(booking) },
            ...(booking.status === 'PENDING'
              ? [{ label: 'Confirm booking', icon: Check, onClick: () => void applyStatus(booking, 'CONFIRMED' as BookingStatus) }]
              : []),
            ...(booking.status === 'ACTIVE' || booking.status === 'CONFIRMED'
              ? [{ label: 'Mark completed', icon: Check, onClick: () => setPending({ booking, status: 'COMPLETED', label: 'mark this ride as completed' }) }]
              : []),
            ...(booking.status !== 'CANCELLED' && booking.status !== 'COMPLETED'
              ? [{ label: 'Cancel booking', icon: X, tone: 'danger' as const, divider: true, onClick: () => setPending({ booking, status: 'CANCELLED', label: 'cancel this booking' }) }]
              : []),
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="Bookings"
        title="Every ride, in one place."
        description="Review reservations, confirm pickups and keep riders updated as their booking moves."
      />

      <PortalFilterBar>
        <PortalField label="Search">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rider, bike or reference" className={`${portalInputClass} pl-10`} />
          </div>
        </PortalField>
        <PortalField label="Status" className="sm:max-w-52">
          <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | BookingStatus)} className={portalInputClass}>
            {statuses.map((item) => <option key={item} value={item}>{item === 'ALL' ? 'All statuses' : item}</option>)}
          </select>
        </PortalField>
        <div className="flex items-center pb-0.5 text-xs text-white/45">{filtered.length} result{filtered.length === 1 ? '' : 's'}</div>
      </PortalFilterBar>

      <PortalTable
        columns={columns}
        rows={filtered}
        rowKey={(booking) => `booking-${booking.id}`}
        minWidth={980}
        pageSize={8}
        emptyTitle="No bookings found"
        emptyMessage="Try a different search or status filter. New reservations appear here automatically."
      />

      <PortalModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Booking #VL-${selected ? String(selected.id).slice(-6) : ''}`}
        description="Pickup details and current progress."
        footer={
          selected && (
            <>
              <Button variant="secondary" onClick={() => void copyReference(selected)}><Copy size={15} /> Copy reference</Button>
              {selected.status === 'PENDING' && <Button onClick={() => void applyStatus(selected, 'CONFIRMED')}><Check size={15} /> Confirm</Button>}
              {selected.status !== 'CANCELLED' && selected.status !== 'COMPLETED' && (
                <Button variant="danger" onClick={() => { setPending({ booking: selected, status: 'CANCELLED', label: 'cancel this booking' }); setSelected(null); }}>
                  Cancel booking
                </Button>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5">
            <div className="relative overflow-hidden rounded-2xl bg-lime p-6 text-midnight">
              <span className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-midnight/10" />
              <div className="relative flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-midnight/65">VELORA rental</p>
                  <h3 className="mt-2 font-display text-2xl font-bold">{selected.bike?.name ?? 'VELORA bike'}</h3>
                </div>
                <span className="rounded-full bg-midnight/15 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-wide text-midnight">{selected.status}</span>
              </div>
              <div className="relative mt-6 grid gap-4 sm:grid-cols-2">
                <div><p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Rider</p><p className="mt-1 font-semibold">{selected.user?.fullName ?? selected.user?.email ?? 'Guest rider'}</p></div>
                <div><p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Paid at pickup</p><p className="mt-1 font-display text-lg font-bold">${Number(selected.totalPrice ?? 0).toFixed(2)}</p></div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-midnight/30 p-4">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Pickup</p>
                <p className="mt-1.5 text-sm font-semibold text-pearl">{new Date(selected.startTime).toLocaleString()}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-midnight/30 p-4">
                <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Return</p>
                <p className="mt-1.5 text-sm font-semibold text-pearl">{new Date(selected.endTime).toLocaleString()}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-lime/40 bg-lime/5 px-4 py-3">
              <span className="font-mono text-xs text-pearl">VL-{selected.id}</span>
              <Link to={`/bikes/${selected.bike?.id ?? 1}`} className="focus-ring rounded text-xs font-bold text-lime hover:underline">View bike details →</Link>
            </div>
          </div>
        )}
      </PortalModal>

      <ConfirmDialog
        open={Boolean(pending)}
        title={pending?.status === 'CANCELLED' ? 'Cancel this booking?' : 'Complete this ride?'}
        message={pending?.status === 'CANCELLED' ? 'The rider will no longer be able to pick up this bike.' : 'The booking will be closed and marked as completed.'}
        itemName={pending ? `#VL-${String(pending.booking.id).slice(-6)}` : undefined}
        confirmLabel={pending?.status === 'CANCELLED' ? 'Cancel booking' : 'Mark completed'}
        loading={updateStatus.isPending}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) void applyStatus(pending.booking, pending.status);
        }}
      />
    </div>
  );
}

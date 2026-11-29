import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bike as BikeIcon,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  MapPin,
  Search,
  Ticket,
  X,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/portal/ConfirmDialog';
import {
  PortalEmptyState,
  PortalField,
  PortalFilterBar,
  PortalPageHeader,
  PortalStatusPill,
  portalInputClass,
} from '../../components/portal/PortalPrimitives';
import { PortalModal } from '../../components/portal/PortalModal';
import { useCancelBooking, useMyBookings } from '../../hooks/useApi';
import { errorMessage } from '../../lib/api';
import { cancelLocalBooking, isLocalBooking, mergeBookings, readLocalBookings } from '../../lib/localBookings';
import { useAppStore } from '../../store/useAppStore';
import type { Booking, BookingStatus } from '../../types';

const statuses: Array<'ALL' | BookingStatus> = ['ALL', 'PENDING', 'CONFIRMED', 'ACTIVE', 'COMPLETED', 'CANCELLED'];

function reference(id: number) {
  return `VL-${String(id).slice(-6)}`;
}

function TicketBars({ seed }: { seed: number }) {
  return (
    <div className="flex h-12 items-end gap-[3px]" aria-hidden="true">
      {Array.from({ length: 30 }).map((_, index) => (
        <span
          key={index}
          className="w-[2px] rounded-full bg-midnight/25"
          style={{ height: `${18 + ((seed + index * 11) % 22)}px` }}
        />
      ))}
    </div>
  );
}

export function AccountBookingsPage() {
  const { data: remote = [], isLoading } = useMyBookings();
  const cancel = useCancelBooking();
  const toast = useAppStore((state) => state.toast);
  const [local, setLocal] = useState<Booking[]>(() => readLocalBookings());
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | BookingStatus>('ALL');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [pendingCancel, setPendingCancel] = useState<Booking | null>(null);

  const bookings = useMemo(() => mergeBookings(remote, local), [remote, local]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return bookings
      .filter((booking) => status === 'ALL' || booking.status === status)
      .filter((booking) => {
        if (!term) return true;
        return [booking.bike?.name ?? '', reference(booking.id), booking.status]
          .some((value) => value.toLowerCase().includes(term));
      })
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [bookings, query, status]);

  const canCancel = (booking: Booking) =>
    (booking.status === 'PENDING' || booking.status === 'CONFIRMED') && new Date(booking.startTime).getTime() > Date.now();

  const copyReference = async (booking: Booking) => {
    try {
      await navigator.clipboard.writeText(reference(booking.id));
      toast('Ticket reference copied.', 'success');
    } catch {
      toast('Could not copy the reference.', 'error');
    }
  };

  const handleCancel = async () => {
    const booking = pendingCancel;
    if (!booking) return;
    if (isLocalBooking(booking)) {
      cancelLocalBooking(booking.id);
      setLocal(readLocalBookings());
      toast('Ticket cancelled (offline demo mode).', 'success');
      setPendingCancel(null);
      setSelected(null);
      return;
    }
    try {
      await cancel.mutateAsync(booking.id);
      toast('Ticket cancelled.', 'success');
      setPendingCancel(null);
      setSelected(null);
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  return (
    <div className="space-y-7">
      <PortalPageHeader
        eyebrow="My tickets"
        title="Your rides, ticket by ticket."
        description="Pickup times, references and everything you need at the studio. Pay at pickup — no card required."
        actions={
          <Link to="/bikes" className="btn-neon inline-flex items-center gap-2">
            Book another bike <ArrowRight size={16} aria-hidden="true" />
          </Link>
        }
      />

      <PortalFilterBar>
        <PortalField label="Search">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Bike, reference or status" className={`${portalInputClass} pl-10`} />
          </div>
        </PortalField>
        <PortalField label="Status" className="sm:max-w-52">
          <select value={status} onChange={(event) => setStatus(event.target.value as 'ALL' | BookingStatus)} className={portalInputClass}>
            {statuses.map((item) => (
              <option key={item} value={item}>{item === 'ALL' ? 'All tickets' : item}</option>
            ))}
          </select>
        </PortalField>
        <div className="flex items-center pb-0.5 text-xs text-white/45">{filtered.length} ticket{filtered.length === 1 ? '' : 's'}</div>
      </PortalFilterBar>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-panel shadow-glass">
          <PortalEmptyState
            icon={Ticket}
            title={isLoading ? 'Loading tickets…' : 'No tickets found'}
            message={isLoading ? 'Checking your bookings.' : query || status !== 'ALL' ? 'Try a different search or status filter.' : 'Book a bike and your ticket will appear here.'}
            action={
              <Link to="/bikes" className="btn-neon inline-flex">
                Explore the fleet
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {filtered.map((booking) => (
            <article key={booking.id} className="relative overflow-hidden rounded-3xl border border-white/10 bg-panel shadow-glass">
              <div className="relative overflow-hidden bg-lime px-5 py-4 text-midnight sm:px-6">
                <span className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-midnight/10" />
                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-midnight/65">VELORA rental ticket</p>
                    <p className="mt-1 font-mono text-sm font-bold">{reference(booking.id)}</p>
                  </div>
                  <PortalStatusPill status={booking.status} />
                </div>
              </div>

              <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:p-6">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime/10 text-lime">
                      <BikeIcon size={18} aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-pearl">{booking.bike?.name ?? 'VELORA bike'}</h2>
                      <p className="text-xs text-white/45">{booking.bike?.type ?? 'Bicycle'} · {booking.bike?.colorOptions?.[0] ?? 'Signature color'}</p>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="flex items-start gap-2">
                      <CalendarDays size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                      <div>
                        <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Pickup</p>
                        <p className="mt-1 text-xs font-semibold text-pearl">{new Date(booking.startTime).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Clock3 size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                      <div>
                        <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Return</p>
                        <p className="mt-1 text-xs font-semibold text-pearl">{new Date(booking.endTime).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin size={15} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
                      <div>
                        <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Studio</p>
                        <p className="mt-1 text-xs font-semibold text-pearl">Downtown</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-row items-end justify-between gap-4 border-t border-dashed border-white/20 pt-4 sm:w-40 sm:flex-col sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <div className="text-right sm:text-left">
                    <p className="font-display text-[10px] font-bold uppercase tracking-wider text-white/40">Pay at pickup</p>
                    <p className="mt-1 font-display text-xl font-bold text-pearl">${Number(booking.totalPrice ?? 0).toFixed(2)}</p>
                  </div>
                  <TicketBars seed={booking.id} />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-midnight/20 px-5 py-3.5 sm:px-6">
                <button
                  type="button"
                  onClick={() => void copyReference(booking)}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/60 transition-colors hover:border-lime/50 hover:text-lime"
                >
                  <Copy size={13} aria-hidden="true" /> Copy reference
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(booking)}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/60 transition-colors hover:border-lime/50 hover:text-lime"
                >
                  <Ticket size={13} aria-hidden="true" /> Details
                </button>
                <Link
                  to={`/bikes/${booking.bike?.id ?? 1}`}
                  className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-white/60 transition-colors hover:border-lime/50 hover:text-lime"
                >
                  <BikeIcon size={13} aria-hidden="true" /> View bike
                </Link>
                {canCancel(booking) && (
                  <button
                    type="button"
                    onClick={() => setPendingCancel(booking)}
                    className="focus-ring ml-auto inline-flex items-center gap-1.5 rounded-full border border-red-500/40 px-3.5 py-2 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <X size={13} aria-hidden="true" /> Cancel
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <PortalModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Ticket ${reference(selected.id)}` : 'Ticket'}
        description="Everything you need for pickup."
        footer={
          <>
            {selected && (
              <Button variant="secondary" onClick={() => void copyReference(selected)}>
                <Copy size={15} /> Copy reference
              </Button>
            )}
            {selected && canCancel(selected) && (
              <Button
                variant="danger"
                onClick={() => {
                  setPendingCancel(selected);
                  setSelected(null);
                }}
              >
                Cancel ticket
              </Button>
            )}
          </>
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
              <div className="relative mt-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-midnight/60">Pay at pickup</p>
                  <p className="mt-1 font-display text-2xl font-bold">${Number(selected.totalPrice ?? 0).toFixed(2)}</p>
                </div>
                <TicketBars seed={selected.id} />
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
              <span className="font-mono text-xs text-pearl">{reference(selected.id)}</span>
              <Link to={`/bikes/${selected.bike?.id ?? 1}`} className="focus-ring rounded text-xs font-bold text-lime hover:underline">
                View bike details →
              </Link>
            </div>
            {isLocalBooking(selected) && (
              <p className="rounded-xl border border-white/10 bg-midnight/30 p-4 text-xs leading-relaxed text-white/50">
                This ticket was saved in offline demo mode because the local API was not running. It is stored on this device.
              </p>
            )}
          </div>
        )}
      </PortalModal>

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title="Cancel this ticket?"
        message="Your pickup will be released and the bike will be available for another rider."
        itemName={pendingCancel ? reference(pendingCancel.id) : undefined}
        confirmLabel="Cancel ticket"
        loading={cancel.isPending}
        onClose={() => setPendingCancel(null)}
        onConfirm={() => void handleCancel()}
      />

      <div className="flex items-center gap-3 rounded-2xl border border-lime/25 bg-lime/5 p-4 text-xs leading-relaxed text-white/55">
        <Check size={16} className="shrink-0 text-lime" aria-hidden="true" />
        Cancellation is free before your pickup time. Bring your ticket reference to the studio — payment is collected when you arrive.
      </div>
    </div>
  );
}

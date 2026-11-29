import type { Booking, BookingStatus } from '../types';

const KEY = 'velora_local_bookings';

export function readLocalBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Booking =>
        Boolean(item) &&
        typeof item === 'object' &&
        'id' in item &&
        'bike' in item &&
        'startTime' in item &&
        'status' in item,
    );
  } catch {
    return [];
  }
}

export function writeLocalBookings(bookings: Booking[]) {
  localStorage.setItem(KEY, JSON.stringify(bookings));
}

export function isLocalBooking(booking: Booking) {
  return !Number.isFinite(booking.id) || booking.id > 10_000_000_000;
}

export function mergeBookings(remote: Booking[] = [], local: Booking[] = readLocalBookings()): Booking[] {
  const remoteIds = new Set(remote.map((booking) => booking.id));
  return [...remote, ...local.filter((booking) => !remoteIds.has(booking.id))];
}

export function updateLocalBookingStatus(id: number, status: BookingStatus) {
  writeLocalBookings(readLocalBookings().map((booking) => (booking.id === id ? { ...booking, status } : booking)));
}

export function cancelLocalBooking(id: number) {
  updateLocalBookingStatus(id, 'CANCELLED');
}

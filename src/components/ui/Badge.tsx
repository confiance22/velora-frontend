import type { ReactNode } from 'react';
import type { BookingStatus, BikeStatus } from '../../types';

const palette: Record<string, string> = {
  PENDING: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
  CONFIRMED: 'border-aqua/40 bg-aqua/10 text-aqua',
  ACTIVE: 'border-lime/40 bg-lime/10 text-lime',
  COMPLETED: 'border-white/20 bg-white/5 text-white/60',
  CANCELLED: 'border-red-400/40 bg-red-400/10 text-red-300',
  AVAILABLE: 'border-lime/40 bg-lime/10 text-lime',
  MAINTENANCE: 'border-orange/40 bg-orange/10 text-orange',
  ADMIN: 'border-violet/50 bg-violet/20 text-violet',
  USER: 'border-aqua/40 bg-aqua/10 text-aqua',
};

export function Badge({ children, tone }: { children: ReactNode; tone?: BookingStatus | BikeStatus | 'ADMIN' | 'USER' }) {
  const key = tone ?? String(children).toUpperCase();
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 font-display text-[10px] font-bold uppercase tracking-widest ${palette[key] ?? palette.PENDING}`}>
      {children}
    </span>
  );
}

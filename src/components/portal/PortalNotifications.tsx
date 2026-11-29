import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CalendarDays, Mail } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { readLocalBookings } from '../../lib/localBookings';

interface ContactMessage {
  reference?: string;
  name?: string;
  subject?: string;
  submittedAt?: string;
}

interface Notice {
  id: string;
  icon: LucideIcon;
  title: string;
  detail: string;
  time: string;
  tone: string;
}

function readMessages(): ContactMessage[] {
  try {
    const raw = localStorage.getItem('velora_contact_messages');
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as ContactMessage[]) : [];
  } catch {
    return [];
  }
}

export function PortalNotifications() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const notices = useMemo<Notice[]>(() => {
    const upcoming = readLocalBookings()
      .filter((booking) => new Date(booking.startTime).getTime() > Date.now() && booking.status !== 'CANCELLED')
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 3)
      .map((booking) => ({
        id: `booking-${booking.id}`,
        icon: CalendarDays,
        title: `Pickup: ${booking.bike?.name ?? 'VELORA bike'}`,
        detail: new Date(booking.startTime).toLocaleString(),
        time: 'Upcoming',
        tone: 'bg-lime/10 text-lime',
      }));

    const messages = readMessages()
      .slice(-3)
      .reverse()
      .map((message, index) => ({
        id: `message-${message.reference ?? index}`,
        icon: Mail,
        title: message.subject ?? 'New enquiry',
        detail: `${message.name ?? 'A rider'} sent a message`,
        time: message.submittedAt ? new Date(message.submittedAt).toLocaleDateString() : 'Recent',
        tone: 'bg-aqua/10 text-aqua',
      }));

    return [...messages, ...upcoming];
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifications"
        aria-expanded={open}
        className="focus-ring relative grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/65 transition-colors hover:border-lime/50 hover:text-lime"
      >
        <Bell size={17} aria-hidden="true" />
        {notices.length > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-lime px-1 font-display text-[9px] font-bold text-midnight">
            {notices.length > 9 ? '9+' : notices.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-panel shadow-glass">
          <div className="border-b border-white/10 px-5 py-3.5">
            <p className="font-display text-sm font-bold text-pearl">Updates</p>
            <p className="mt-0.5 text-xs text-white/45">Recent enquiries and pickups</p>
          </div>
          <div className="max-h-80 divide-y divide-white/[0.06] overflow-y-auto">
            {notices.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-white/45">No new updates yet.</p>
            ) : (
              notices.map((notice) => {
                const Icon = notice.icon;
                return (
                  <div key={notice.id} className="flex gap-3 px-5 py-3.5">
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${notice.tone}`}>
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-pearl">{notice.title}</p>
                      <p className="mt-0.5 truncate text-xs text-white/50">{notice.detail}</p>
                      <p className="mt-1 font-display text-[10px] uppercase tracking-wider text-white/35">{notice.time}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

const statusStyles: Record<string, string> = {
  PENDING: 'border-amber-400/50 bg-amber-400/10 text-amber-500',
  CONFIRMED: 'border-lime/50 bg-lime/10 text-lime',
  ACTIVE: 'border-aqua/50 bg-aqua/10 text-aqua',
  COMPLETED: 'border-white/25 bg-white/5 text-white/55',
  CANCELLED: 'border-red-400/50 bg-red-400/10 text-red-400',
  AVAILABLE: 'border-lime/50 bg-lime/10 text-lime',
  MAINTENANCE: 'border-orange/50 bg-orange/10 text-orange',
  ADMIN: 'border-violet/50 bg-violet/10 text-violet',
  USER: 'border-aqua/50 bg-aqua/10 text-aqua',
};

export function PortalStatusPill({ status, label }: { status: string; label?: string }) {
  const classes = statusStyles[status.toUpperCase()] ?? 'border-white/20 bg-white/5 text-white/60';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wide ${classes}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label ?? status}
    </span>
  );
}

const avatarStyles = [
  'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  'bg-lime/15 text-lime',
  'bg-violet/15 text-violet',
  'bg-aqua/15 text-aqua',
];

export function PortalAvatar({ name, className = '' }: { name: string; className?: string }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const index = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarStyles.length;
  return (
    <span
      aria-hidden="true"
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-xs font-bold ${avatarStyles[index]} ${className}`}
    >
      {initials || 'VL'}
    </span>
  );
}

export function PortalPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-pearl sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function PortalStatCard({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 shadow-glass transition-all duration-300 hover:-translate-y-0.5 ${
        accent ? 'border-lime bg-lime text-midnight' : 'border-white/10 bg-panel text-pearl'
      }`}
    >
      {!accent && <span className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-lime/5" />}
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className={`text-xs font-medium ${accent ? 'text-midnight/65' : 'text-white/50'}`}>{label}</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums tracking-tight">{value}</p>
          {hint && <p className={`mt-1 text-[11px] ${accent ? 'text-midnight/65' : 'text-white/40'}`}>{hint}</p>}
        </div>
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${accent ? 'bg-midnight/15 text-midnight' : 'bg-lime/10 text-lime'}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

export function PortalPanel({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-panel shadow-glass ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {title && <h2 className="font-display text-base font-bold text-pearl">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-white/50">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PortalEmptyState({
  icon: Icon,
  title,
  message,
  action,
}: {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-lime/10 text-lime">
        <Icon size={26} aria-hidden="true" />
      </span>
      <h3 className="font-display text-lg font-bold text-pearl">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-white/50">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PortalFilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-panel px-4 py-3.5 shadow-glass sm:flex-row sm:flex-wrap sm:items-end">
      {children}
    </div>
  );
}

export function PortalField({
  label,
  children,
  className = '',
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block min-w-[180px] flex-1 ${className}`}>
      <span className="mb-1.5 block font-display text-xs font-semibold text-pearl">{label}</span>
      {children}
    </label>
  );
}

export const portalInputClass =
  'h-11 w-full rounded-xl border border-white/15 bg-midnight px-3.5 text-sm text-pearl placeholder:text-white/35 transition-colors focus:border-lime/60 focus:outline-none focus:ring-2 focus:ring-lime/20';

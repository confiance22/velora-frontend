import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bike,
  CalendarCheck2,
  ChevronDown,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { ThemeToggle } from '../ui/ThemeToggle';
import { PortalAvatar } from './PortalPrimitives';
import { PortalNotifications } from './PortalNotifications';

export type PortalMode = 'admin' | 'account';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: LucideIcon;
  items: NavItem[];
}

const groupsByMode: Record<PortalMode, NavGroup[]> = {
  admin: [
    {
      id: 'workspace',
      label: 'Workspace',
      icon: LayoutDashboard,
      items: [
        { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck2 },
        { to: '/admin/fleet', label: 'Fleet', icon: Bike },
      ],
    },
    {
      id: 'insights',
      label: 'Insights',
      icon: BarChart3,
      items: [
        { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
        { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
      ],
    },
    {
      id: 'settings',
      label: 'Account',
      icon: UserCircle,
      items: [{ to: '/admin/profile', label: 'Profile', icon: UserCircle }],
    },
  ],
  account: [
    {
      id: 'rides',
      label: 'My rides',
      icon: Bike,
      items: [
        { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/account/bookings', label: 'My bookings', icon: CalendarCheck2 },
      ],
    },
    {
      id: 'settings',
      label: 'Account',
      icon: UserCircle,
      items: [{ to: '/account/profile', label: 'Profile', icon: UserCircle }],
    },
  ],
};

const isItemActive = (pathname: string, item: NavItem) =>
  item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);

export function PortalLayout({ mode }: { mode: PortalMode }) {
  const { user, logout, toast } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const groups = groupsByMode[mode];
  const root = mode === 'admin' ? '/admin' : '/account';

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    groups.forEach((group) => {
      initial[group.id] = group.items.some((item) => isItemActive(location.pathname, item));
    });
    return initial;
  });

  const currentLabel = useMemo(() => {
    const active = groups.flatMap((group) => group.items).find((item) => isItemActive(location.pathname, item));
    return active?.label ?? 'Overview';
  }, [groups, location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    const owner = groups.find((group) => group.items.some((item) => isItemActive(location.pathname, item)));
    if (owner) setOpenGroups((state) => ({ ...state, [owner.id]: true }));
  }, [groups, location.pathname]);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [profileOpen]);

  const handleLogout = () => {
    logout();
    toast('Signed out. See you on the road.', 'success');
    navigate('/');
  };

  const sidebar = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col text-pearl">
      <div className="flex items-center gap-3 px-5 py-5">
        <Link to="/" className="focus-ring flex items-center gap-3 rounded-xl" aria-label="VELORA home">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime text-midnight shadow-glow">
            <Bike size={20} strokeWidth={2.4} />
          </span>
          {!isCollapsed && (
            <span>
              <span className="block font-display text-base font-bold tracking-[0.18em]">VELORA</span>
              <span className="mt-0.5 block font-display text-[10px] font-bold uppercase tracking-[0.18em] text-lime">
                {mode === 'admin' ? 'Admin portal' : 'Rider portal'}
              </span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="focus-ring ml-auto rounded-lg p-2 text-white/60 lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-2" aria-label={`${mode} navigation`}>
        {groups.map((group) => {
          const expanded = isCollapsed ? false : Boolean(openGroups[group.id]);
          const groupActive = group.items.some((item) => isItemActive(location.pathname, item));
          const Icon = group.icon;
          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() => {
                  if (isCollapsed) {
                    setCollapsed(false);
                    setOpenGroups((state) => ({ ...state, [group.id]: true }));
                    return;
                  }
                  setOpenGroups((state) => ({ ...state, [group.id]: !state[group.id] }));
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isCollapsed ? 'justify-center' : 'justify-between'
                } ${
                  groupActive
                    ? 'bg-lime/10 text-lime'
                    : 'text-white/55 hover:bg-lime/5 hover:text-pearl'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon size={19} className="shrink-0" aria-hidden="true" />
                  {!isCollapsed && <span className="truncate">{group.label}</span>}
                </span>
                {!isCollapsed && (
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className={`shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
                  />
                )}
              </button>
              <div
                className={`grid transition-all duration-300 ease-in-out ${
                  expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="space-y-1 py-1 pl-5">
                    {group.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          onClick={() => setMobileOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 ${
                              isActive
                                ? 'bg-lime text-midnight shadow-glow'
                                : 'text-white/50 hover:bg-white/5 hover:text-pearl'
                            }`
                          }
                        >
                          <ItemIcon size={16} className="shrink-0" aria-hidden="true" />
                          {!isCollapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-4">
        <Link
          to="/bikes"
          onClick={() => setMobileOpen(false)}
          className={`focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/55 transition-colors hover:bg-white/5 hover:text-pearl ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <Bike size={18} aria-hidden="true" />
          {!isCollapsed && 'Browse fleet'}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className={`focus-ring flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/55 transition-colors hover:bg-red-500/10 hover:text-red-400 ${
            isCollapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut size={18} aria-hidden="true" />
          {!isCollapsed && 'Sign out'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-midnight text-pearl">
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-white/10 bg-panel transition-[width] duration-300 lg:flex ${
          collapsed ? 'w-[84px]' : 'w-72'
        }`}
      >
        {sidebar(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-white/10 bg-panel shadow-glass">
            {sidebar(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-white/10 bg-panel/90 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="focus-ring rounded-lg p-2 text-white/60 lg:hidden"
          >
            <Menu size={21} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="focus-ring hidden rounded-lg p-2 text-white/50 transition-colors hover:bg-white/5 hover:text-pearl lg:block"
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <div className="hidden min-w-0 sm:block">
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-white/40">
              VELORA / {mode === 'admin' ? 'Admin' : 'Account'}
            </p>
            <p className="truncate font-display text-sm font-bold text-pearl">{currentLabel}</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/"
              className="focus-ring hidden items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs text-white/60 transition-colors hover:border-lime/50 hover:text-lime sm:inline-flex"
            >
              <ArrowLeft size={14} aria-hidden="true" /> View site
            </Link>
            <PortalNotifications />
            <ThemeToggle />
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((value) => !value)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                className="focus-ring flex items-center gap-2 rounded-full border border-white/15 py-1 pl-1 pr-2.5 transition-colors hover:border-lime/50"
              >
                <PortalAvatar name={user?.fullName ?? 'VELORA rider'} className="h-7 w-7 rounded-full text-[10px]" />
                <span className="hidden max-w-24 truncate text-xs font-semibold text-pearl sm:block">
                  {user?.fullName?.split(' ')[0] ?? 'Rider'}
                </span>
                <ChevronDown size={14} className="text-white/45" aria-hidden="true" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-white/10 bg-panel shadow-glass">
                  <div className="border-b border-white/10 px-4 py-3.5">
                    <p className="truncate font-display text-sm font-bold text-pearl">{user?.fullName ?? 'VELORA rider'}</p>
                    <p className="mt-0.5 truncate text-xs text-white/45">{user?.email ?? 'guest@velora.city'}</p>
                  </div>
                  <NavLink
                    to={`${root}/profile`}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm text-white/65 transition-colors hover:bg-white/5 hover:text-pearl"
                  >
                    <UserRound size={16} aria-hidden="true" /> Profile
                  </NavLink>
                  <NavLink
                    to="/contact"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-3 text-sm text-white/65 transition-colors hover:bg-white/5 hover:text-pearl"
                  >
                    <Inbox size={16} aria-hidden="true" /> Contact support
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 border-t border-white/10 px-4 py-3 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut size={16} aria-hidden="true" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

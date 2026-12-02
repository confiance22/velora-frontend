import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { MobileAppBanner } from './components/mobile/MobileAppBanner';
import { SmoothScroll } from './components/film/SmoothScroll';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Loader } from './components/ui/Loader';
import { useAppStore } from './store/useAppStore';
import { scrollToAppSection, setRouteMode, type RouteMode } from './experience/scrollState';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const FleetPage = lazy(() => import('./pages/FleetPage').then((m) => ({ default: m.FleetPage })));
const BikeDetailsPage = lazy(() => import('./pages/BikeDetailsPage').then((m) => ({ default: m.BikeDetailsPage })));
const BookingPage = lazy(() => import('./pages/BookingPage').then((m) => ({ default: m.BookingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const PortalLayout = lazy(() => import('./components/portal/PortalLayout').then((m) => ({ default: m.PortalLayout })));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage').then((m) => ({ default: m.AdminBookingsPage })));
const AdminFleetPage = lazy(() => import('./pages/admin/AdminFleetPage').then((m) => ({ default: m.AdminFleetPage })));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })));
const AdminEnquiriesPage = lazy(() => import('./pages/admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage })));
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage').then((m) => ({ default: m.AdminProfilePage })));

const AccountDashboardPage = lazy(() => import('./pages/account/AccountDashboardPage').then((m) => ({ default: m.AccountDashboardPage })));
const AccountBookingsPage = lazy(() => import('./pages/account/AccountBookingsPage').then((m) => ({ default: m.AccountBookingsPage })));
const AccountProfilePage = lazy(() => import('./pages/account/AccountProfilePage').then((m) => ({ default: m.AccountProfilePage })));

function NotFoundPage() {
  return (
    <div className="container-shell flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="font-display text-[8rem] font-bold leading-none text-gradient">404</div>
      <h1 className="mt-4 font-display text-3xl font-bold ink">This path has no ride.</h1>
      <p className="mt-3 text-ink-muted">Let's get you back on the road.</p>
      <Link to="/" className="btn-ink mt-8">Back to home</Link>
    </div>
  );
}

function PortalNotFound({ portal }: { portal: 'admin' | 'account' }) {
  const root = portal === 'admin' ? '/admin' : '/account';
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-7xl font-bold text-gradient">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold ink">This page is off the route.</h1>
      <p className="mt-2 text-sm text-ink-muted">Choose a destination from the sidebar to keep moving.</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to={root} className="btn-ink inline-flex">Back to dashboard</Link>
        <Link to="/" className="btn-line inline-flex">Back to site</Link>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash === '#get-the-app') {
      const timer = window.setTimeout(scrollToAppSection, 120);
      return () => window.clearTimeout(timer);
    }
    if (hash) {
      const timer = window.setTimeout(
        () => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }),
        120,
      );
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);
  return null;
}

function routeModeFor(pathname: string): RouteMode {
  if (pathname === '/') return 'home';
  if (/^\/bikes\/\d+$/.test(pathname)) return 'detail';
  if (pathname === '/bikes') return 'fleet';
  return 'passive';
}

function isPortalRoute(pathname: string) {
  return pathname.startsWith('/admin') || pathname.startsWith('/account');
}

export default function App() {
  const location = useLocation();
  const logout = useAppStore((s) => s.logout);
  const toast = useAppStore((s) => s.toast);
  const isPortal = isPortalRoute(location.pathname);

  useEffect(() => {
    setRouteMode(routeModeFor(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    const onUnauthorized = () => {
      logout();
      toast('Your session expired. Please sign in again.', 'error');
    };
    window.addEventListener('velora:unauthorized', onUnauthorized);
    return () => window.removeEventListener('velora:unauthorized', onUnauthorized);
  }, [logout, toast]);

  return (
    <div className="relative min-h-screen app-shell">
      <ScrollToTop />
      <SmoothScroll />
      {!isPortal && <Navbar />}
      {!isPortal && location.pathname === '/' && <MobileAppBanner />}
      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.32 }}
          className="relative z-10"
        >
          <Suspense fallback={<Loader label="Loading page" />}>
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/bikes" element={<FleetPage />} />
              <Route path="/bikes/:id" element={<BikeDetailsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/book/:id" element={<ProtectedRoute><BookingPage /></ProtectedRoute>} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route path="/my-rentals" element={<Navigate to="/account/bookings" replace />} />

              <Route path="/admin" element={<ProtectedRoute adminOnly><PortalLayout mode="admin" /></ProtectedRoute>}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="fleet" element={<AdminFleetPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="enquiries" element={<AdminEnquiriesPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
                <Route path="*" element={<PortalNotFound portal="admin" />} />
              </Route>

              <Route path="/account" element={<ProtectedRoute><PortalLayout mode="account" /></ProtectedRoute>}>
                <Route index element={<AccountDashboardPage />} />
                <Route path="bookings" element={<AccountBookingsPage />} />
                <Route path="profile" element={<AccountProfilePage />} />
                <Route path="*" element={<PortalNotFound portal="account" />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
      {!isPortal && <Footer />}
    </div>
  );
}

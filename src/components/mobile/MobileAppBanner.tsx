import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownToLine, X } from 'lucide-react';
import { BANNER_DISMISSED_KEY } from '../../config/mobile';
import { scrollToAppSection } from '../../experience/scrollState';

/** Small, dismissible hint for mobile browsers visiting the home page. */
export function MobileAppBanner() {
  const reduced = useReducedMotion() ?? false;
  const [isMobile, setIsMobile] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const agent = navigator.userAgent || '';
    setIsMobile(/Android|iPhone|iPad|iPod|Mobile/i.test(agent));
    try {
      setDismissed(window.localStorage.getItem(BANNER_DISMISSED_KEY) === '1');
    } catch {
      setDismissed(false);
    }
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Storage can be unavailable; dismissal still applies for this session.
    }
  };

  return (
    <AnimatePresence>
      {isMobile && !dismissed ? (
        <motion.div
          initial={reduced ? false : { y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduced ? undefined : { y: 80, opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
          className="glass-strong fixed bottom-3 left-3 right-3 z-20 flex items-center gap-2 rounded-3xl p-2 pl-4 md:hidden"
          role="region"
          aria-label="Get the VELORA app"
        >
          <Link
            to="/#get-the-app"
            onClick={(event) => {
              if (window.location.pathname === '/') {
                event.preventDefault();
                scrollToAppSection();
              }
            }}
            className="focus-ring flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1.5"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-ice">
              <ArrowDownToLine size={16} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[11px] font-bold ink">Ride from your pocket</span>
              <span className="block truncate text-[10px] text-ink-muted">Get the VELORA app →</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss app banner"
            className="focus-ring nav-icon-btn !h-8 !w-8 shrink-0"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

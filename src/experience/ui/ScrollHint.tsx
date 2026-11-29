import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { experienceState } from '../scrollState';

const HIDE_AT = 0.035;

export function ScrollHint() {
  const rootRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion() ?? false;

  useEffect(() => {
    let frame = 0;
    let hidden = false;

    const tick = () => {
      const shouldHide = experienceState.progress > HIDE_AT;
      if (shouldHide !== hidden) {
        hidden = shouldHide;
        const root = rootRef.current;
        if (root) {
          root.style.opacity = shouldHide ? '0' : '1';
          root.setAttribute('aria-hidden', String(shouldHide));
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none fixed bottom-6 left-1/2 z-20 -translate-x-1/2 transition-opacity duration-300"
      style={{ opacity: 1 }}
    >
      <div className="flex flex-col items-center gap-2 rounded-full border border-white/10 bg-midnight/60 px-5 py-3 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-white/60 backdrop-blur-md">
        <span>Scroll to direct</span>
        <ArrowDown size={14} className={prefersReduced ? 'text-lime' : 'text-lime animate-bounce'} aria-hidden="true" />
      </div>
    </div>
  );
}

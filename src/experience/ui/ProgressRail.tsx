import { useEffect, useRef } from 'react';
import { experienceState, scrollToProgress } from '../scrollState';
import { useExperienceStore } from '../store';
import { CHAPTERS } from './ChapterText';

export function ProgressRail() {
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const progress = Math.min(1, Math.max(0, experienceState.progress));
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${progress.toFixed(4)})`;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <nav
      aria-label="Story chapters"
      className="pointer-events-none fixed right-3 top-1/2 z-20 hidden -translate-y-1/2 sm:block"
    >
      <div className="relative flex flex-col items-end gap-2 py-2.5">
        <div className="absolute bottom-2.5 right-[9px] top-2.5 w-px bg-white/15" aria-hidden="true" />
        <div
          ref={fillRef}
          className="absolute bottom-2.5 right-[9px] top-2.5 w-px origin-top bg-lime shadow-[0_0_12px_rgba(198,255,0,0.8)]"
          style={{ transform: 'scaleY(0)' }}
          aria-hidden="true"
        />
        {CHAPTERS.map((chapter, index) => {
          const active = activeChapter === index;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => scrollToProgress(chapter.center)}
              aria-label={`Go to chapter ${chapter.number}: ${chapter.label}`}
              aria-current={active ? 'step' : undefined}
              className="group focus-ring pointer-events-auto relative flex h-5 w-5 items-center justify-center rounded-full"
            >
              <span
                aria-hidden="true"
                className={`block rounded-full border transition-all duration-300 ${
                  active
                    ? 'h-2.5 w-2.5 border-lime bg-lime shadow-[0_0_14px_rgba(198,255,0,0.9)]'
                    : 'h-2 w-2 border-white/40 bg-midnight group-hover:border-lime group-focus-visible:border-lime'
                }`}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-8 whitespace-nowrap rounded-md border border-white/10 bg-panel/95 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-[0.2em] text-pearl opacity-0 shadow-glass backdrop-blur transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {chapter.number} · {chapter.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

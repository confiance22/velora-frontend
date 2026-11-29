import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check } from 'lucide-react';
import { ChapterText } from '../experience/ui/ChapterText';
import { ProgressRail } from '../experience/ui/ProgressRail';
import { ScrollHint } from '../experience/ui/ScrollHint';
import { experienceState, setRouteMode } from '../experience/scrollState';
import { chapterAt, PALETTE } from '../experience/timeline';
import { useExperienceStore } from '../experience/store';
import { GetAppSection } from '../components/mobile/GetAppSection';

gsap.registerPlugin(ScrollTrigger);

const SWATCHES = [
  { name: 'Sky', hex: '#7DD3FC' },
  { name: 'Cobalt', hex: '#0284C7' },
  { name: 'Midnight', hex: '#1E293B' },
  { name: 'Ice', hex: '#38BDF8' },
  { name: 'Slate', hex: '#0F172A' },
];

/** The home page is a scroll score, not a stack of web sections. */
export function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scrollVh, setScrollVh] = useState(() => (window.innerWidth < 768 ? 700 : 1000));
  const activeChapter = useExperienceStore((state) => state.activeChapter);
  const setActiveChapter = useExperienceStore((state) => state.setActiveChapter);
  const frameColor = useExperienceStore((state) => state.frameColor);
  const setFrameColor = useExperienceStore((state) => state.setFrameColor);

  useEffect(() => {
    const onResize = () => setScrollVh(window.innerWidth < 768 ? 700 : 1000);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setRouteMode('home');
    const root = rootRef.current;
    if (!root) return undefined;

    const proxy = { progress: 0 };
    const decay = (_time: number, deltaMs: number) => {
      experienceState.velocity *= Math.exp(-(deltaMs / 1000) * 3.6);
    };
    gsap.ticker.add(decay);

    const timeline = gsap.to(proxy, {
      progress: 1,
      ease: 'none',
      onUpdate: () => {
        experienceState.progress = proxy.progress;
        setActiveChapter(chapterAt(proxy.progress));
      },
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.65,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          experienceState.velocity = Math.max(-3, Math.min(3, self.getVelocity() / 2200));
        },
      },
    });

    ScrollTrigger.refresh();
    return () => {
      gsap.ticker.remove(decay);
      timeline.scrollTrigger?.kill();
      timeline.kill();
      experienceState.velocity = 0;
    };
  }, [setActiveChapter]);

  const chooseColor = (hex: string) => {
    experienceState.colorOverride = hex;
    experienceState.accentOverride = hex;
    setFrameColor(hex);
  };

  const resumeTimeline = () => {
    experienceState.colorOverride = null;
    experienceState.accentOverride = null;
  };

  return (
    <div ref={rootRef} data-experience-root className="relative" style={{ height: `${scrollVh}vh` }}>
      <div id="how-it-works" className="pointer-events-none absolute left-0" style={{ top: '86vh' }} aria-hidden="true" />

      {/* Scroll-linked overlay in the gap before the final CTA chapter; the 3D score stays untouched. */}
      <GetAppSection rootRef={rootRef} />

      <div className="pointer-events-none fixed inset-0 z-10">
        <ChapterText />
      </div>

      <ProgressRail />
      <ScrollHint />

      <AnimatePresence>
        {activeChapter === 3 && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.45 }}
            className="fixed bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-pearl/15 bg-midnight/85 p-2 backdrop-blur-2xl"
            aria-label="Frame color switcher"
          >
            {SWATCHES.map((swatch) => (
              <button
                key={swatch.hex}
                type="button"
                aria-label={`${swatch.name} frame`}
                aria-pressed={frameColor === swatch.hex}
                onClick={() => chooseColor(swatch.hex)}
                className={`focus-ring grid h-9 w-9 place-items-center rounded-full border-2 transition-transform hover:scale-110 ${frameColor === swatch.hex ? 'scale-110 border-white' : 'border-white/20'}`}
                style={{ background: swatch.hex, boxShadow: frameColor === swatch.hex ? `0 0 18px ${swatch.hex}` : undefined }}
              >
                {frameColor === swatch.hex && <Check size={14} className="text-midnight" />}
              </button>
            ))}
            <button
              type="button"
              onClick={resumeTimeline}
              className="focus-ring ml-1 rounded-full border border-pearl/15 px-3 py-2 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-pearl/60 hover:border-lime/50 hover:text-lime"
            >
              Auto
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="sr-only" aria-live="polite">
        {`Chapter ${activeChapter + 1} of 8. ${PALETTE.length} signature finishes available.`}
      </div>
    </div>
  );
}

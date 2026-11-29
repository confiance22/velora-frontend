/* eslint-disable react-refresh/only-export-components -- chapter data is shared with the other experience UI files */
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { experienceState } from '../scrollState';
import { useExperienceStore } from '../store';

export type Chapter = {
  id: string;
  number: string;
  label: string;
  start: number;
  end: number;
  center: number;
  eyebrow: string;
  titleLines: string[];
  body: string;
  spec: string;
  cta?: { label: string; to: string };
};

export const CHAPTERS: Chapter[] = [
  {
    id: 'hero',
    number: '01',
    label: 'Hero',
    start: 0,
    end: 0.1,
    center: 0.05,
    eyebrow: 'The Light-Line collection',
    titleLines: ['Ride the Future', 'of the City.'],
    body: 'A cinematic machine, engineered for the way cities move.',
    spec: '2026 collection · Light-Line',
    cta: { label: 'Explore fleet', to: '/bikes' },
  },
  {
    id: 'exploded',
    number: '02',
    label: 'Anatomy',
    start: 0.1,
    end: 0.25,
    center: 0.175,
    eyebrow: 'Anatomy · 01',
    titleLines: ['Engineered Piece', 'by Piece'],
    body: 'Every component earns its place. Scroll to pull the machine apart.',
    spec: '24 precision parts · one continuous line',
  },
  {
    id: 'wheel',
    number: '03',
    label: 'Wheel',
    start: 0.25,
    end: 0.38,
    center: 0.315,
    eyebrow: 'Detail · 02',
    titleLines: ['Built to Glow'],
    body: 'Halo rims, turbine chainring and a Light-Line that never sleeps.',
    spec: 'Halo rims · turbine chainring',
  },
  {
    id: 'color',
    number: '04',
    label: 'Color',
    start: 0.38,
    end: 0.5,
    center: 0.44,
    eyebrow: 'Finish · 03',
    titleLines: ['Your Color.', 'Your Ride.'],
    body: 'The whole world moves with your finish — lime, ember, violet, aqua, magenta.',
    spec: '05 signature finishes',
  },
  {
    id: 'ride',
    number: '05',
    label: 'Motion',
    start: 0.5,
    end: 0.68,
    center: 0.59,
    eyebrow: 'Motion · 04',
    titleLines: ['Feel the Speed'],
    body: 'A neon night city, rushing past in a blur. Stop scrolling and it settles.',
    spec: 'Neon night · motion study',
  },
  {
    id: 'showroom',
    number: '06',
    label: 'Showroom',
    start: 0.68,
    end: 0.82,
    center: 0.75,
    eyebrow: 'Collection · 05',
    titleLines: ['Pick Your', 'Machine'],
    body: 'City, mountain, electric. Three personalities on one rotating stage.',
    spec: '03 machines · one stage',
  },
  {
    id: 'how',
    number: '07',
    label: 'Process',
    start: 0.82,
    end: 0.92,
    center: 0.87,
    eyebrow: 'Process · 06',
    titleLines: ['Three Steps.', 'Zero Friction.'],
    body: 'Choose. Book. Ride. Pay at pickup and cancel free before your rental.',
    spec: 'Choose · book · ride',
  },
  {
    id: 'cta',
    number: '08',
    label: 'Book',
    start: 0.92,
    end: 1,
    center: 0.96,
    eyebrow: 'The city is yours',
    titleLines: ['Your City.', 'Your Ride.'],
    body: 'Book your VELORA and take the Light-Line out tonight.',
    spec: 'Available tonight · free cancellation',
    cta: { label: 'Book Your Ride', to: '/bikes' },
  },
];

type ChapterVariants = {
  container: Variants;
  char: Variants;
  copy: Variants;
};

function createVariants(reduced: boolean): ChapterVariants {
  if (reduced) {
    return {
      container: {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0.25 } },
        exit: { opacity: 0, transition: { duration: 0.15 } },
      },
      char: {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0.25 } },
      },
      copy: {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0.25 } },
      },
    };
  }

  return {
    container: {
      hidden: { opacity: 1 },
      visible: { opacity: 1, transition: { staggerChildren: 0.028, delayChildren: 0.04 } },
      exit: { opacity: 0, y: -14, transition: { duration: 0.22, ease: 'easeIn' } },
    },
    char: {
      hidden: { opacity: 0, y: '112%', z: -70, clipPath: 'inset(0% 0% 100% 0%)' },
      visible: {
        opacity: 1,
        y: '0%',
        z: 0,
        clipPath: 'inset(0% 0% 0% 0%)',
        transition: { duration: 0.72, ease: 'easeOut' },
      },
    },
    copy: {
      hidden: { opacity: 0, y: 22 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
    },
  };
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function ChapterText() {
  const activeChapter = useExperienceStore((s) => s.activeChapter);
  const prefersReduced = useReducedMotion() ?? false;
  const chapter = CHAPTERS[activeChapter] ?? CHAPTERS[0];
  const parallaxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced) {
      if (parallaxRef.current) parallaxRef.current.style.transform = '';
      return;
    }

    let frame = 0;
    const tick = () => {
      const progress = clamp01(experienceState.progress);
      const current = CHAPTERS[experienceState.activeChapter] ?? CHAPTERS[0];
      const span = Math.max(0.001, current.end - current.start);
      const local = clamp01((progress - current.start) / span);
      const velocityLean = Math.max(-1, Math.min(1, experienceState.dampedVelocity)) * -4;
      const offset = (0.5 - local) * 16 + velocityLean;
      if (parallaxRef.current) {
        const still = prefersReduced || experienceState.reducedMotion;
        parallaxRef.current.style.transform = still ? '' : `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [prefersReduced]);

  const variants = createVariants(prefersReduced || experienceState.reducedMotion);
  const Heading = activeChapter === 0 ? motion.h1 : motion.h2;

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-full sm:w-[min(64vw,780px)]"
        style={{
          background:
            'linear-gradient(90deg, rgb(var(--velora-midnight) / 0.9) 0%, rgb(var(--velora-midnight) / 0.52) 58%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-56 sm:hidden"
        style={{ background: 'linear-gradient(0deg, rgb(var(--velora-midnight) / 0.88), transparent)' }}
      />
      <div className="container-shell relative flex h-full items-end pb-24 sm:items-center sm:pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={chapter.id}
            variants={variants.container}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="max-w-3xl"
          >
            <motion.p
              variants={variants.copy}
              className="mb-5 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/5 px-4 py-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime backdrop-blur-sm"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_10px_#7DD3FC]" />
              {chapter.eyebrow}
            </motion.p>

            <div ref={parallaxRef} style={{ transformStyle: 'preserve-3d' }}>
              <Heading
                variants={variants.container}
                initial="hidden"
                animate="visible"
                className="font-display text-[clamp(2.8rem,7.4vw,6.6rem)] font-bold leading-[0.94] tracking-[-0.05em] text-pearl"
                style={{ perspective: 900, transformStyle: 'preserve-3d' }}
              >
                {chapter.titleLines.map((line, lineIndex) => (
                  <span key={`${lineIndex}-${line}`} className="block">
                    {line.split(' ').map((word, wordIndex) => (
                      <span
                        key={`${wordIndex}-${word}`}
                        className="mr-[0.22em] inline-flex overflow-hidden pb-[0.12em] align-bottom"
                      >
                        {Array.from(word).map((char, charIndex) => (
                          <motion.span
                            key={charIndex}
                            variants={variants.char}
                            className="inline-block will-change-transform"
                            style={{ transformStyle: 'preserve-3d' }}
                          >
                            {char}
                          </motion.span>
                        ))}
                      </span>
                    ))}
                  </span>
                ))}
              </Heading>
            </div>

            <motion.p variants={variants.copy} className="mt-6 max-w-xl text-base leading-relaxed text-pearl/70 sm:text-lg">
              {chapter.body}
            </motion.p>

            {chapter.cta ? (
              <motion.div variants={variants.copy} className="mt-8">
                <Link to={chapter.cta.to} className="btn-neon pointer-events-auto inline-flex items-center gap-2 group">
                  {chapter.cta.label}
                  <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </motion.div>
            ) : null}

            <motion.div
              variants={variants.copy}
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-pearl/10 pt-4 font-display text-[10px] font-bold uppercase tracking-[0.22em] text-pearl/50"
            >
              <span className="text-lime">Chapter {chapter.number} / 08</span>
              <span>{chapter.spec}</span>
              <span className="hidden sm:inline">VELORA Light-Line</span>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

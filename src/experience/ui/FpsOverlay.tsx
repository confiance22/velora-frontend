import { useEffect, useRef } from 'react';
import { experienceState } from '../scrollState';
import { useExperienceStore } from '../store';

const isDev = import.meta.env.DEV;

export function FpsOverlay() {
  const showFps = useExperienceStore((s) => s.showFps);
  const toggleFps = useExperienceStore((s) => s.toggleFps);
  const fpsRef = useRef<HTMLSpanElement>(null);
  const qualityRef = useRef<HTMLSpanElement>(null);
  const chapterRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isDev) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'f' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      toggleFps();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleFps]);

  useEffect(() => {
    if (!isDev || !showFps) return;

    let frame = 0;
    let frames = 0;
    let last = performance.now();

    const paint = () => {
      const fps = Math.round((frames * 1000) / (performance.now() - last));
      if (fpsRef.current) fpsRef.current.textContent = String(fps);
      if (qualityRef.current) qualityRef.current.textContent = experienceState.quality;
      if (chapterRef.current) chapterRef.current.textContent = String(experienceState.activeChapter + 1).padStart(2, '0');
      if (progressRef.current) {
        progressRef.current.textContent = `${Math.round(Math.min(1, Math.max(0, experienceState.progress)) * 100)}%`;
      }
    };

    const tick = (now: number) => {
      frames += 1;
      if (now - last >= 500) {
        paint();
        frames = 0;
        last = now;
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [showFps]);

  if (!isDev || !showFps) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-4 left-4 z-[70] rounded-lg border border-lime/20 bg-midnight/80 px-3 py-2 font-mono text-[10px] uppercase leading-relaxed tracking-widest text-white/45 shadow-glass backdrop-blur-md"
    >
      <div>
        FPS <span ref={fpsRef} className="text-lime">--</span> · QUALITY <span ref={qualityRef} className="text-aqua">high</span>
      </div>
      <div>
        CH <span ref={chapterRef} className="text-pearl">01</span>/08 · PROGRESS{' '}
        <span ref={progressRef} className="text-pearl">0%</span> · [F] HIDE
      </div>
    </div>
  );
}

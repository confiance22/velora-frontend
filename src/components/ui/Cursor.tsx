import { useEffect, useRef } from 'react';

/** Desktop-only neon cursor. Hidden for touch devices and reduced motion. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let targetX = x;
    let targetY = y;
    let frame = 0;
    const move = (event: MouseEvent) => {
      x = event.clientX;
      y = event.clientY;
      targetX = x;
      targetY = y;
      const interactive = (event.target as HTMLElement)?.closest('a,button,input,select,textarea,[role="button"]');
      if (interactive) {
        const rect = interactive.getBoundingClientRect();
        targetX = x + (rect.left + rect.width / 2 - x) * 0.24;
        targetY = y + (rect.top + rect.height / 2 - y) * 0.24;
      }
      ring.current?.classList.toggle('scale-150', Boolean(interactive));
      ring.current?.classList.toggle('border-lime', Boolean(interactive));
    };
    const loop = () => {
      rx += (targetX - rx) * 0.16;
      ry += (targetY - ry) * 0.16;
      if (dot.current) dot.current.style.transform = `translate3d(${x - 3}px, ${y - 3}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx - 16}px, ${ry - 16}px, 0)`;
      frame = requestAnimationFrame(loop);
    };
    document.documentElement.style.cursor = 'none';
    window.addEventListener('mousemove', move);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', move);
      document.documentElement.style.cursor = '';
    };
  }, []);

  return (
    <>
      <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-1.5 w-1.5 rounded-full bg-lime md:block" />
      <div ref={ring} className="pointer-events-none fixed left-0 top-0 z-[90] hidden h-8 w-8 rounded-full border border-white/40 transition-transform duration-200 md:block" />
    </>
  );
}

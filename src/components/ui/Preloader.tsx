import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useProgress } from '@react-three/drei';
import { useExperienceStore } from '../../experience/store';

export function Preloader() {
  const { progress, active } = useProgress();
  const [visible, setVisible] = useState(true);
  const setLoaded = useExperienceStore((state) => state.setLoaded);

  useEffect(() => {
    // Procedural geometry loads no assets, so useProgress may never reach 100.
    // Always release the curtain after a short maximum wait.
    if ((!active && progress >= 100) || !active) {
      const timer = window.setTimeout(() => {
        setVisible(false);
        setLoaded(true);
      }, progress >= 100 ? 450 : 1400);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [active, progress, setLoaded]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-7 bg-midnight"
        >
          <div className="font-display text-4xl font-bold tracking-[0.3em] text-gradient">VELORA</div>
          <div className="relative h-20 w-20">
            <div className="absolute inset-0 rounded-full border border-white/10" />
            <div className="absolute inset-1 animate-spin rounded-full border-2 border-transparent border-t-lime border-r-aqua [animation-duration:1.15s]" />
            <div className="absolute inset-[26px] rounded-full border border-white/20" />
            {Array.from({ length: 8 }, (_, index) => (
              <span
                key={index}
                className="absolute left-1/2 top-1/2 h-6 w-px origin-top -translate-x-1/2 bg-white/20"
                style={{ transform: `translateX(-50%) rotate(${index * 45}deg)` }}
              />
            ))}
          </div>
          <div className="h-1 w-56 overflow-hidden rounded-full bg-white/10">
            <motion.div className="h-full bg-lime shadow-glow" animate={{ width: `${progress}%` }} transition={{ ease: 'easeOut' }} />
          </div>
          <span className="font-display text-[10px] uppercase tracking-[0.35em] text-white/40">Building your ride · {Math.round(progress)}%</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

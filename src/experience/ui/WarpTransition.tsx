import { motion, useReducedMotion } from 'framer-motion';

export function WarpTransition({ pathname }: { pathname: string }) {
  const prefersReduced = useReducedMotion() ?? false;

  if (prefersReduced) {
    return (
      <motion.div
        key={`${pathname}-reduced`}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[80] bg-gradient-to-br from-lime via-aqua to-violet"
        initial={{ opacity: 0.28 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
      />
    );
  }

  return (
    <motion.div
      key={pathname}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80]"
      style={{
        background: 'linear-gradient(115deg, #7DD3FC 0%, #38BDF8 32%, #1E293B 62%, #0F172A 84%, #0284C7 100%)',
      }}
      initial={{ clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 }}
      animate={{
        clipPath: ['inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 0%)', 'inset(0% 0% 100% 0%)'],
      }}
      transition={{ duration: 0.5, times: [0, 0.45, 1], ease: 'easeInOut' }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(245,247,255,0.45),transparent_55%)]" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-pearl/70 shadow-[0_0_24px_6px_rgba(245,247,255,0.55)]" />
    </motion.div>
  );
}

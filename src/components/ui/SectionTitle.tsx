import { motion } from 'framer-motion';

export function SectionTitle({ eyebrow, title, subtitle, center = false }: { eyebrow?: string; title: string; subtitle?: string; center?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7 }}
      className={`max-w-3xl space-y-4 ${center ? 'mx-auto text-center' : ''}`}
    >
      {eyebrow && <div className="font-display text-xs font-bold uppercase tracking-[0.35em] text-lime">{eyebrow}</div>}
      <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">{title}</h2>
      {subtitle && <p className="text-base leading-relaxed text-white/55 sm:text-lg">{subtitle}</p>}
    </motion.div>
  );
}

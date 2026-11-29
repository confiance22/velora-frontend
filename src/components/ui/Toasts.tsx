import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export function Toasts() {
  const { toasts, dismissToast } = useAppStore();
  const icons = { success: CheckCircle2, error: AlertCircle, info: Info };
  const colors = { success: 'text-lime', error: 'text-orange', info: 'text-aqua' };

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[80] flex w-[min(92vw,360px)] flex-col gap-3" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = icons[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              className="glass-strong pointer-events-auto flex items-start gap-3 rounded-2xl p-4"
            >
              <Icon className={`mt-0.5 shrink-0 ${colors[toast.type]}`} size={18} />
              <p className="flex-1 text-sm leading-snug text-white/85">{toast.message}</p>
              <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification" className="text-white/40 hover:text-white">
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

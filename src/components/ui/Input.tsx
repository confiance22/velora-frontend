import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

const base =
  'focus-ring w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-pearl placeholder:text-white/30 transition-colors hover:border-white/20 focus:border-lime/60';

interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(function Input(
  { label, error, hint, className = '', id, ...props },
  ref,
) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      {label && <span className="block font-display text-xs font-semibold uppercase tracking-widest text-white/60">{label}</span>}
      <input ref={ref} id={id} className={`${base} ${error ? 'border-red-400/60' : ''} ${className}`} {...props} />
      {error ? <span className="block text-xs text-red-300">{error}</span> : hint ? <span className="block text-xs text-white/40">{hint}</span> : null}
    </label>
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(function Select(
  { label, error, className = '', id, children, ...props },
  ref,
) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      {label && <span className="block font-display text-xs font-semibold uppercase tracking-widest text-white/60">{label}</span>}
      <select ref={ref} id={id} className={`${base} [&>option]:bg-panel ${className}`} {...props}>
        {children}
      </select>
      {error && <span className="block text-xs text-red-300">{error}</span>}
    </label>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(function Textarea(
  { label, error, className = '', id, ...props },
  ref,
) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      {label && <span className="block font-display text-xs font-semibold uppercase tracking-widest text-white/60">{label}</span>}
      <textarea ref={ref} id={id} className={`${base} min-h-24 resize-y ${className}`} {...props} />
      {error && <span className="block text-xs text-red-300">{error}</span>}
    </label>
  );
});

import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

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
      {label && <span className="field-label">{label}</span>}
      <input
        ref={ref}
        id={id}
        className={`field-control ${error ? 'field-error' : ''} ${className}`}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error ? <span className="field-message block">{error}</span> : hint ? <span className="text-ink-muted block text-xs">{hint}</span> : null}
    </label>
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(function Select(
  { label, error, className = '', id, children, ...props },
  ref,
) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      {label && <span className="field-label">{label}</span>}
      <select ref={ref} id={id} className={`field-control ${error ? 'field-error' : ''} ${className}`} {...props}>
        {children}
      </select>
      {error && <span className="field-message block">{error}</span>}
    </label>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(function Textarea(
  { label, error, className = '', id, ...props },
  ref,
) {
  return (
    <label className="block space-y-2" htmlFor={id}>
      {label && <span className="field-label">{label}</span>}
      <textarea ref={ref} id={id} className={`field-control min-h-24 resize-y ${error ? 'field-error' : ''} ${className}`} {...props} />
      {error && <span className="field-message block">{error}</span>}
    </label>
  );
});

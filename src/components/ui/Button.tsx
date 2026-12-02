import { forwardRef, type ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, className = '', children, disabled, ...props },
  ref,
) {
  const sizes = { sm: '!px-4 !py-2 !text-[0.72rem]', md: '', lg: '!px-8 !py-4 !text-sm' };
  const variants = {
    primary: 'btn-ink',
    secondary: 'btn-line',
    ghost: 'nav-link',
    danger: 'btn-line !border-ink/40 !text-ink',
  };
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={`focus-ring ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});

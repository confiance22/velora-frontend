import type { HTMLAttributes } from 'react';

export function Card({ className = '', glow = false, children, ...props }: HTMLAttributes<HTMLDivElement> & { glow?: boolean }) {
  return (
    <div
      className={`glass rounded-3xl transition-all duration-500 ${glow ? 'hover:border-lime/40 hover:shadow-glow' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

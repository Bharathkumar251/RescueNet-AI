import clsx from 'clsx';
import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
}

export function Button({ variant = 'primary', className, children, ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        variant === 'primary' && 'bg-signal text-void hover:bg-signal/90',
        variant === 'secondary' && 'bg-panel2 text-paper border border-line hover:border-data/50',
        variant === 'ghost' && 'text-fog hover:text-paper',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

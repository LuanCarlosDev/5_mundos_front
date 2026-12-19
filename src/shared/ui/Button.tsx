import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-primary text-accent-primary-fg border-2 border-accent-primary hover:bg-accent-primary-hover hover:border-accent-primary-hover font-semibold',
  secondary:
    'bg-accent-secondary text-accent-secondary-fg border-2 border-accent-secondary hover:bg-accent-secondary-hover hover:border-accent-secondary-hover font-semibold',
  outline:
    'bg-elevated text-ink-primary border border-line hover:border-accent-primary hover:bg-[var(--bg-hover)]',
  ghost:
    'bg-transparent text-ink-primary border border-transparent hover:border-line-subtle hover:bg-[var(--bg-hover)]',
  danger:
    'bg-status-danger-bg text-status-danger border-2 border-status-danger hover:bg-status-danger hover:text-accent-secondary-fg font-semibold',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs tracking-wider uppercase gap-1.5',
  md: 'h-10 px-4 text-sm tracking-wide gap-2',
  lg: 'h-12 px-6 text-base tracking-wide gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'outline',
    size = 'md',
    loading = false,
    leftIcon,
    rightIcon,
    disabled,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-sans transition-colors select-none',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        leftIcon && <span className="shrink-0 flex items-center">{leftIcon}</span>
      )}
      <span>{children}</span>
      {!loading && rightIcon && <span className="shrink-0 flex items-center">{rightIcon}</span>}
    </button>
  );
});

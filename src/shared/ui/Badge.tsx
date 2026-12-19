import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from './cn';

export type BadgeVariant = 'neutral' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surface text-ink-secondary border-line',
  primary: 'bg-elevated text-accent-primary border-accent-primary',
  secondary: 'bg-accent-secondary text-accent-secondary-fg border-accent-secondary',
  success: 'bg-status-success-bg text-status-success border-status-success',
  warning: 'bg-status-warning-bg text-status-warning border-status-warning',
  danger: 'bg-status-danger-bg text-status-danger border-status-danger',
  info: 'bg-status-info-bg text-status-info border-status-info',
};

export function Badge({ variant = 'neutral', icon, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.06em] border',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}

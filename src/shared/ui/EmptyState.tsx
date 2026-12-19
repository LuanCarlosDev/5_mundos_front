import type { ReactNode } from 'react';
import { cn } from './cn';

export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center p-10 border border-dashed border-line bg-surface/60',
        className,
      )}
    >
      <div className="h-12 w-12 flex items-center justify-center border border-line bg-elevated text-accent-primary mb-4">
        {icon}
      </div>
      <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-ink-primary">
        {title}
      </h3>
      <p className="text-sm text-ink-secondary mt-2 max-w-md">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

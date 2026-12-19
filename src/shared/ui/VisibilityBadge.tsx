import { Eye, Lock, Shield } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { cn } from './cn';

export type VisibilityLevel = 'PRIVATE' | 'TEAM' | 'REVEALED';

interface VisibilityBadgeProps {
  visibility: VisibilityLevel;
  className?: string;
}

const visibilityStyles: Record<
  VisibilityLevel,
  { bg: string; fg: string; border: string; Icon: typeof Lock }
> = {
  PRIVATE: {
    bg: 'bg-[var(--vis-private-bg)]',
    fg: 'text-[var(--vis-private-fg)]',
    border: 'border-[var(--vis-private-border)]',
    Icon: Lock,
  },
  TEAM: {
    bg: 'bg-[var(--vis-team-bg)]',
    fg: 'text-[var(--vis-team-fg)]',
    border: 'border-[var(--vis-team-border)]',
    Icon: Shield,
  },
  REVEALED: {
    bg: 'bg-[var(--vis-revealed-bg)]',
    fg: 'text-[var(--vis-revealed-fg)]',
    border: 'border-[var(--vis-revealed-border)]',
    Icon: Eye,
  },
};

export function VisibilityBadge({ visibility, className }: VisibilityBadgeProps) {
  const { bg, fg, border, Icon } = visibilityStyles[visibility];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold uppercase tracking-[0.06em] border',
        bg,
        fg,
        border,
        className,
      )}
      title={`Visibilidade: ${ptBR.visibility[visibility]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{ptBR.visibility[visibility]}</span>
    </span>
  );
}

import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { cn } from './cn';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  side?: 'left' | 'right';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  footer?: ReactNode;
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-xl',
};

export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = 'right',
  size = 'md',
  children,
  footer,
}: DrawerProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--bg-overlay)]" />
        <DialogPrimitive.Content
          className={cn(
            'fixed top-0 bottom-0 z-50 w-full bg-elevated flex flex-col focus:outline-none',
            side === 'right' ? 'right-0 border-l-2 border-line' : 'left-0 border-r-2 border-line',
            sizeClasses[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-line bg-surface">
            <div>
              <DialogPrimitive.Title className="font-display text-lg font-bold text-ink-primary">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-sm text-ink-secondary mt-1">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label={ptBR.common.close}
              className="p-1.5 text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)] border border-transparent hover:border-line"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </DialogPrimitive.Close>
          </div>
          <div className="p-5 overflow-y-auto flex-1">{children}</div>
          {footer && (
            <div className="px-5 py-3.5 border-t border-line bg-surface flex items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

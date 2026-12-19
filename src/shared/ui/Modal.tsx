import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { cn } from './cn';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--bg-overlay)]" />
        <DialogPrimitive.Content
          className={cn(
            'panel-ornate !fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)]',
            'shadow-modal max-h-[90vh] flex flex-col overflow-hidden focus:outline-none',
            sizeClasses[size],
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-line bg-surface shrink-0">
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
          <div className="p-5 overflow-y-auto min-h-0 flex-1">{children}</div>
          {footer && (
            <div className="px-5 py-3.5 border-t border-line bg-surface flex items-center justify-end gap-2 shrink-0">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

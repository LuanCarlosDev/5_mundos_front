import { AlertTriangle, CheckSquare, Info, X, XOctagon } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { useUiStore, type ToastVariant } from '@/shared/stores/ui.store';
import { cn } from './cn';

const variantStyles: Record<
  ToastVariant,
  { border: string; bg: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    border: 'border-status-info',
    bg: 'bg-status-info-bg',
    iconColor: 'text-status-info',
    Icon: Info,
  },
  success: {
    border: 'border-status-success',
    bg: 'bg-status-success-bg',
    iconColor: 'text-status-success',
    Icon: CheckSquare,
  },
  warning: {
    border: 'border-status-warning',
    bg: 'bg-status-warning-bg',
    iconColor: 'text-status-warning',
    Icon: AlertTriangle,
  },
  danger: {
    border: 'border-status-danger',
    bg: 'bg-status-danger-bg',
    iconColor: 'text-status-danger',
    Icon: XOctagon,
  },
};

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const { border, bg, iconColor, Icon } = variantStyles[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto flex items-start gap-3 p-3.5 border-2 shadow-panel',
              bg,
              border,
            )}
          >
            <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', iconColor)} strokeWidth={1.75} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-ink-primary">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-ink-secondary mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={ptBR.common.close}
              className="p-1 text-ink-secondary hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

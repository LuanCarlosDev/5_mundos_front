import { AlertTriangle } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = ptBR.common.confirm,
  cancelLabel = ptBR.common.cancel,
  destructive = true,
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => void onConfirm()}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        {destructive && (
          <div className="p-2 border border-status-danger bg-status-danger-bg text-status-danger shrink-0">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          </div>
        )}
        <p className="text-sm text-ink-secondary leading-relaxed">{description}</p>
      </div>
    </Modal>
  );
}

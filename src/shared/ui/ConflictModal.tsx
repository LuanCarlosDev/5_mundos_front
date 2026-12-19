import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

export interface ConflictFieldDiff {
  label: string;
  localValue: string;
  serverValue: string;
}

export interface ConflictModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resourceName: string;
  diffs?: ConflictFieldDiff[];
  loadingServer?: boolean;
  onReloadServer: () => void;
}

export function ConflictModal({
  open,
  onOpenChange,
  resourceName,
  diffs = [],
  loadingServer = false,
  onReloadServer,
}: ConflictModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Conflito de Edição (409)"
      description={`Outro colaborador atualizou ${resourceName} enquanto você editava.`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Manter meu rascunho na tela
          </Button>
          <Button
            variant="primary"
            onClick={onReloadServer}
            loading={loadingServer}
            leftIcon={<RefreshCw className="h-4 w-4" strokeWidth={1.75} />}
          >
            Recarregar versão atual do servidor
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 p-3 border border-status-warning bg-status-warning-bg text-status-warning text-sm">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" strokeWidth={1.75} />
          <p>
            Para proteger o trabalho da equipe contra sobrescrita acidental, compare as alterações
            abaixo ou recarregue a versão mais recente antes de salvar novamente.
          </p>
        </div>

        {diffs.length > 0 && (
          <div className="border border-line overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-surface border-b border-line">
                  <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary border-r border-line-subtle">
                    Campo
                  </th>
                  <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary border-r border-line-subtle">
                    Seu Rascunho
                  </th>
                  <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    Versão Atual no Servidor
                  </th>
                </tr>
              </thead>
              <tbody>
                {diffs.map((d) => (
                  <tr key={d.label} className="border-b last:border-b-0 border-line-subtle">
                    <td className="px-3 py-2 font-semibold border-r border-line-subtle">
                      {d.label}
                    </td>
                    <td className="px-3 py-2 text-ink-secondary border-r border-line-subtle whitespace-pre-wrap">
                      {d.localValue || '—'}
                    </td>
                    <td className="px-3 py-2 text-accent-primary whitespace-pre-wrap">
                      {d.serverValue || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}

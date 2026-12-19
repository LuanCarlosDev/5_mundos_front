import { useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { ApiError } from '@/shared/api/client';
import type { World } from '@/shared/api/types';
import { notify } from '@/shared/stores/ui.store';
import { Button, Card, Select } from '@/shared/ui';
import { collaborationApi } from './collaboration.api';

interface ImportExportSectionProps {
  projectId: string;
  worlds: World[];
}

export function ImportExportSection({ projectId, worlds }: ImportExportSectionProps) {
  const [targetWorldId, setTargetWorldId] = useState<string>(worlds[0]?.id ?? '');
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleExport = async (scope: 'project' | 'world', format: 'json' | 'markdown') => {
    setExporting(true);
    try {
      const data = await collaborationApi.exportData(projectId, {
        worldId: scope === 'world' ? targetWorldId : undefined,
        format,
      });
      const content =
        format === 'markdown' && typeof data.markdown === 'string'
          ? data.markdown
          : JSON.stringify(data, null, 2);
      const blob = new Blob([content], {
        type: format === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `5mundos-${scope}.${format === 'markdown' ? 'md' : 'json'}`;
      a.click();
      URL.revokeObjectURL(url);
      notify({ variant: 'success', title: 'Exportação concluída com sucesso.' });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Erro ao exportar',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetWorldId) return;
    setImporting(true);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      await collaborationApi.importIntoWorld(projectId, targetWorldId, parsed);
      notify({
        variant: 'success',
        title: 'Backup JSON importado no mundo selecionado.',
      });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Falha na importação',
        description:
          err instanceof ApiError
            ? err.message
            : 'Envie um arquivo JSON válido no formato schemaVersion "1.0".',
      });
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  return (
    <Card header={<h3 className="text-xs">Importação e Exportação (Backup)</h3>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Select
              label="Mundo Alvo"
              value={targetWorldId}
              onValueChange={setTargetWorldId}
              options={worlds.map((w) => ({ value: w.id, label: w.name }))}
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            loading={exporting}
            onClick={() => void handleExport('world', 'json')}
            leftIcon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Exportar Mundo (JSON)
          </Button>
          <Button
            variant="outline"
            size="sm"
            loading={exporting}
            onClick={() => void handleExport('world', 'markdown')}
            leftIcon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Exportar Mundo (Markdown)
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={exporting}
            onClick={() => void handleExport('project', 'json')}
            leftIcon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Exportar Projeto Inteiro (JSON)
          </Button>
        </div>

        <div className="pt-4 border-t border-line-subtle flex flex-wrap items-center justify-between gap-3">
          <div className="max-w-xl">
            <p className="text-sm font-semibold">Importar Backup JSON (schemaVersion 1.0)</p>
            <p className="text-xs text-ink-secondary mt-0.5">
              Importa eras, eventos, pastas, documentos, entidades e relacionamentos para dentro do
              mundo selecionado acima.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 h-9 px-4 text-xs font-semibold uppercase tracking-wider border-2 border-accent-primary bg-elevated hover:bg-[var(--bg-hover)] cursor-pointer">
            <Upload className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
            <span>{importing ? 'Importando...' : 'Selecionar JSON'}</span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              disabled={importing}
              onChange={handleImportFile}
            />
          </label>
        </div>
      </div>
    </Card>
  );
}

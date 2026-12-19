import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { RestorableItemType, TrashItem } from '@/shared/api/types';
import { canWriteContent } from '@/shared/permissions/permissions';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  Table,
  type TableColumn,
} from '@/shared/ui';
import { collaborationApi } from './collaboration.api';

const TRASH_TYPE_LABELS: Record<RestorableItemType, string> = {
  DOCUMENT: 'Documento',
  FOLDER: 'Pasta',
  ENTITY: 'Entidade',
  TIMELINE_EVENT: 'Evento',
  TIMELINE_ERA: 'Era',
  MAP: 'Mapa',
  MARKER: 'Marcador',
};

export function TrashPage() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const queryClient = useQueryClient();
  const myRole = useWorldStore((s) => s.myRole);
  const canRestore = canWriteContent(myRole);
  const [purgeTarget, setPurgeTarget] = useState<TrashItem | null>(null);

  const trashQuery = useQuery({
    queryKey: queryKeys.trash(projectId ?? '', worldId ?? ''),
    queryFn: () => collaborationApi.listTrash(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const restoreMutation = useMutation({
    mutationFn: (item: TrashItem) =>
      collaborationApi.restoreTrash(projectId!, worldId!, {
        itemType: item.itemType,
        itemId: item.id,
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trash(projectId!, worldId!) });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.worldOverview(projectId!, worldId!),
      });
      notify({ variant: 'success', title: res.message });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao restaurar item',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const purgeMutation = useMutation({
    mutationFn: (item: TrashItem) =>
      collaborationApi.purgeTrash(projectId!, worldId!, {
        itemType: item.itemType,
        itemId: item.id,
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.trash(projectId!, worldId!) });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.worldOverview(projectId!, worldId!),
      });
      setPurgeTarget(null);
      notify({ variant: 'info', title: res.message });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir permanentemente',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const columns: TableColumn<TrashItem>[] = [
    {
      key: 'type',
      header: 'Tipo',
      width: '140px',
      render: (item) => <Badge variant="neutral">{TRASH_TYPE_LABELS[item.itemType]}</Badge>,
    },
    {
      key: 'title',
      header: 'Item',
      render: (item) => <span className="font-semibold text-ink-primary">{item.title}</span>,
    },
    {
      key: 'deletedAt',
      header: 'Excluído em',
      render: (item) => (
        <span className="text-xs text-ink-secondary">
          {item.deletedAt ? new Date(item.deletedAt).toLocaleString('pt-BR') : '—'}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expira em',
      render: (item) => (
        <span className="text-xs text-ink-secondary">
          {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString('pt-BR') : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'right',
      width: '260px',
      render: (item) =>
        canRestore ? (
          <div className="inline-flex items-center justify-end gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={restoreMutation.isPending}
              onClick={() => restoreMutation.mutate(item)}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              Restaurar
            </Button>
            <Button
              variant="danger"
              size="sm"
              loading={purgeMutation.isPending && purgeTarget?.id === item.id}
              onClick={() => setPurgeTarget(item)}
              leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              Excluir
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-line pb-4">
        <p className="section-label text-xs mb-1">
          Retenção: {trashQuery.data?.retentionDays ?? 30} dias
        </p>
        <h1 className="text-2xl">{ptBR.nav.trash}</h1>
      </div>

      {trashQuery.isLoading ? (
        <Card>
          <Skeleton lines={5} />
        </Card>
      ) : trashQuery.isError ? (
        <Card>
          <p className="text-sm text-status-danger mb-3">
            Não foi possível carregar a lixeira deste mundo.
          </p>
          <Button variant="outline" onClick={() => void trashQuery.refetch()}>
            {ptBR.common.retry}
          </Button>
        </Card>
      ) : (trashQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          icon={<Trash2 className="h-6 w-6" strokeWidth={1.75} />}
          title="Lixeira vazia"
          description="Itens excluídos deste mundo (documentos, pastas, entidades, eras, eventos, mapas e marcadores) ficam disponíveis aqui para restauração."
        />
      ) : (
        <Table
          columns={columns}
          data={trashQuery.data!.items}
          rowKey={(i) => `${i.itemType}-${i.id}`}
        />
      )}

      <ConfirmDialog
        open={Boolean(purgeTarget)}
        onOpenChange={(open) => !open && setPurgeTarget(null)}
        title={`Excluir permanentemente "${purgeTarget?.title ?? ''}"?`}
        description="Este item será removido definitivamente do banco de dados e não poderá mais ser restaurado."
        confirmLabel="Excluir Permanentemente"
        loading={purgeMutation.isPending}
        onConfirm={() => {
          if (purgeTarget) purgeMutation.mutate(purgeTarget);
        }}
      />
    </div>
  );
}

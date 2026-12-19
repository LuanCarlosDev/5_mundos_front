import { useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Bell, CheckSquare, Download } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { projectsApi } from '@/features/projects/projects.api';
import { ptBR } from '@/i18n/pt-BR';
import { queryKeys } from '@/shared/api/queryKeys';
import type { ContentTargetType } from '@/shared/api/types';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Select,
  Skeleton,
  Tabs,
} from '@/shared/ui';
import { collaborationApi } from './collaboration.api';

export function ActivityPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const setUnreadMentionsCount = useWorldStore((s) => s.setUnreadMentionsCount);
  const [worldFilter, setWorldFilter] = useState('ALL');

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
  });

  const mentionsQuery = useQuery({
    queryKey: queryKeys.mentions(projectId ?? ''),
    queryFn: () => collaborationApi.listMentions(projectId!),
    enabled: Boolean(projectId),
  });

  const activityQuery = useInfiniteQuery({
    queryKey: queryKeys.activity(projectId ?? '', worldFilter === 'ALL' ? undefined : worldFilter),
    queryFn: ({ pageParam }) =>
      collaborationApi.listActivity(projectId!, {
        worldId: worldFilter === 'ALL' ? undefined : worldFilter,
        cursor: pageParam ?? undefined,
        limit: 30,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.nextCursor : undefined),
    enabled: Boolean(projectId),
  });

  const markReadMutation = useMutation({
    mutationFn: (mentionId: string) => collaborationApi.markMentionRead(projectId!, mentionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.mentions(projectId!) });
    },
  });

  const handleMarkAllRead = async () => {
    const unread = (mentionsQuery.data ?? []).filter((m) => !m.readAt);
    if (unread.length === 0) return;
    await Promise.all(unread.map((m) => collaborationApi.markMentionRead(projectId!, m.id)));
    setUnreadMentionsCount(0);
    void queryClient.invalidateQueries({ queryKey: queryKeys.mentions(projectId!) });
    notify({ variant: 'success', title: 'Todas as menções exibidas foram marcadas como lidas.' });
  };

  const handleDownloadAuditReport = async () => {
    try {
      const res = await collaborationApi.getAuditReportText(
        projectId!,
        worldFilter === 'ALL' ? undefined : worldFilter,
      );
      const blob = new Blob([res.report], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `auditoria-${projectId}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      notify({ variant: 'success', title: 'Relatório de auditoria baixado.' });
    } catch {
      notify({ variant: 'danger', title: 'Não foi possível gerar o relatório.' });
    }
  };

  const resolveMentionLink = (worldId: string, type: ContentTargetType, id: string): string => {
    const base = `/projects/${projectId}/worlds/${worldId}`;
    switch (type) {
      case 'DOCUMENT':
        return `${base}/documents?docId=${id}`;
      case 'ENTITY':
        return `${base}/entities/${id}`;
      case 'TIMELINE_EVENT':
        return `${base}/timeline?eventId=${id}`;
      case 'MAP':
        return `${base}/maps?mapId=${id}`;
      case 'MARKER':
        return `${base}/maps?markerId=${id}`;
    }
  };

  const logs = useMemo(
    () => activityQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [activityQuery.data],
  );
  const unreadCount = (mentionsQuery.data ?? []).filter((m) => !m.readAt).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="section-label text-xs mb-1">Colaboração e Auditoria</p>
          <h1 className="text-2xl">{ptBR.nav.activity}</h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDownloadAuditReport}
          leftIcon={<Download className="h-4 w-4" strokeWidth={1.75} />}
        >
          Baixar Relatório (.txt)
        </Button>
      </div>

      <Tabs
        items={[
          {
            value: 'mentions',
            label: `Notificações e Menções (${unreadCount})`,
            icon: <Bell className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <div className="flex flex-col gap-4">
                {unreadCount > 0 && (
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleMarkAllRead}
                      leftIcon={<CheckSquare className="h-3.5 w-3.5" />}
                    >
                      Marcar todas como lidas
                    </Button>
                  </div>
                )}

                {mentionsQuery.isLoading ? (
                  <Card>
                    <Skeleton lines={4} />
                  </Card>
                ) : (mentionsQuery.data?.length ?? 0) === 0 ? (
                  <EmptyState
                    icon={<Bell className="h-6 w-6" strokeWidth={1.75} />}
                    title="Nenhuma menção recebida"
                    description="Quando algum colaborador mencionar você com @email em um comentário, a notificação aparecerá aqui."
                  />
                ) : (
                  <div className="flex flex-col gap-3">
                    {mentionsQuery.data!.map((m) => (
                      <Card
                        key={m.id}
                        accentColor={!m.readAt ? 'var(--accent-primary)' : undefined}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              {!m.readAt && <Badge variant="primary">Nova</Badge>}
                              <span className="font-semibold text-sm">{m.comment.author.name}</span>
                              <span className="text-xs text-ink-secondary">
                                {new Date(m.createdAt).toLocaleString('pt-BR')}
                              </span>
                            </div>
                            <p className="text-sm text-ink-primary">{m.comment.content}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Link
                              to={resolveMentionLink(
                                m.comment.worldId,
                                m.comment.targetType,
                                m.comment.targetId,
                              )}
                            >
                              <Button variant="outline" size="sm">
                                Abrir Item
                              </Button>
                            </Link>
                            {!m.readAt && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => markReadMutation.mutate(m.id)}
                              >
                                Lida
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            value: 'logs',
            label: 'Log de Atividades',
            icon: <Activity className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <div className="flex flex-col gap-4">
                <div className="max-w-xs">
                  <Select
                    label="Filtrar por Mundo"
                    value={worldFilter}
                    onValueChange={setWorldFilter}
                    options={[
                      { value: 'ALL', label: 'Todo o projeto' },
                      ...(projectQuery.data?.worlds ?? []).map((w) => ({
                        value: w.id,
                        label: w.name,
                      })),
                    ]}
                  />
                </div>

                {activityQuery.isLoading ? (
                  <Card>
                    <Skeleton lines={5} />
                  </Card>
                ) : logs.length === 0 ? (
                  <EmptyState
                    icon={<Activity className="h-6 w-6" strokeWidth={1.75} />}
                    title="Nenhuma atividade registrada"
                    description="As ações de criação, edição, exclusão, restauração e import/export ficam registradas aqui."
                  />
                ) : (
                  <>
                    <Card>
                      <ul className="divide-y divide-line-subtle">
                        {logs.map((log) => (
                          <li
                            key={log.id}
                            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar
                                name={log.actor.name}
                                color={log.actor.cursorColor}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <p className="text-sm text-ink-primary">
                                  <strong>{log.actor.name}</strong> —{' '}
                                  <Badge variant="neutral" className="mx-1">
                                    {log.action}
                                  </Badge>{' '}
                                  <span className="font-semibold">
                                    {log.targetTitle || log.targetType}
                                  </span>
                                  {log.world ? ` em ${log.world.name}` : ''}
                                </p>
                                <p className="text-xs text-ink-secondary">
                                  {new Date(log.createdAt).toLocaleString('pt-BR')}
                                </p>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </Card>
                    {activityQuery.hasNextPage && (
                      <div className="flex justify-center">
                        <Button
                          variant="outline"
                          loading={activityQuery.isFetchingNextPage}
                          onClick={() => void activityQuery.fetchNextPage()}
                        >
                          Carregar Mais Atividades
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
